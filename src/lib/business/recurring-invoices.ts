// @polsia:user-owned — recurring retainer schedule orchestration.
import 'server-only';

import { canonicalUrl, hostedInvoicePath } from '@/lib/business/canonical-url';
import {
  createHostedInvoice,
  hasSavedPaymentDestination,
  sendHostedInvoice,
} from '@/lib/business/hosted-invoice-delivery';
import {
  calculateInvoiceTotals,
  type InvoiceDraft,
  type InvoiceTemplate,
  validateInvoice,
} from '@/lib/business/invoice';
import { isInvoiceTemplate } from '@/lib/business/invoice-templates';
import {
  getTrialAccountState,
  TRIAL_RECURRING_LIMIT_MESSAGE,
} from '@/lib/business/pro-trial-usage';
import {
  calculateDueDate,
  calculateNextIssueDate,
  dueDateOffset,
  dueOccurrences,
  intervalLabel,
  invoiceNumberForSequence,
  isDateOnly,
  MAX_CATCH_UP_OCCURRENCES,
  normalizeInterval,
  type RecurringInterval,
} from '@/lib/business/recurring-invoice-rules';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import { invoiceDraftSchema } from '@/lib/contracts/hosted-invoice';
import {
  type RecurringInvoiceCreateRequest,
  recurringInvoiceCreateRequestSchema,
} from '@/lib/contracts/recurring-invoice';
import { prisma } from '@/lib/db';

const CLAIM_LOCK_MS = 10 * 60 * 1000;
const MAX_SCHEDULES = 100;

function dateValue(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function toDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function errorsFromValidation(error: {
  issues: Array<{ path: Array<string | number>; message: string }>;
}) {
  return Object.fromEntries(
    error.issues.map((issue) => [issue.path.join('.') || 'form', issue.message]),
  );
}

function intervalFromRow(row: {
  intervalKind: string;
  intervalValue: number;
  intervalUnit: string | null;
}): RecurringInterval {
  return normalizeInterval({
    kind: row.intervalKind as 'weekly' | 'monthly' | 'custom',
    value: row.intervalValue,
    unit: row.intervalUnit as 'days' | 'weeks' | 'months',
  });
}

function parsedDraft(value: unknown): {
  draft: InvoiceDraft;
  template: InvoiceTemplate;
  language?: DocumentLanguage;
} | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as { draft?: unknown; template?: unknown; language?: unknown };
  const draft = invoiceDraftSchema.safeParse(record.draft);
  if (!draft.success) return null;
  if (!isInvoiceTemplate(record.template)) return null;
  // Older snapshots have no language; delivery then falls back to the saved client's language.
  const language =
    record.language === 'es' || record.language === 'en' ? record.language : undefined;
  return { draft: draft.data, template: record.template, ...(language ? { language } : {}) };
}

async function itemForSchedule(
  schedule: Awaited<ReturnType<typeof prisma.recurringInvoiceSchedule.findUniqueOrThrow>>,
) {
  const parsed = parsedDraft(schedule.draft);
  if (!parsed) return null;
  const totalCents = calculateInvoiceTotals(parsed.draft).totalCents;
  const deliveries = await prisma.recurringInvoiceDelivery.findMany({
    where: { scheduleId: schedule.id },
    orderBy: { scheduledIssueDate: 'desc' },
    take: 5,
  });
  const hostedIds = deliveries.flatMap((delivery) =>
    delivery.hostedInvoiceId ? [delivery.hostedInvoiceId] : [],
  );
  const hostedInvoices = hostedIds.length
    ? await prisma.hostedInvoice.findMany({
        where: { id: { in: hostedIds }, userId: schedule.userId },
      })
    : [];
  const hostedById = new Map(hostedInvoices.map((invoice) => [invoice.id, invoice]));
  return {
    id: schedule.id,
    status: schedule.status as 'active' | 'paused' | 'stopped',
    clientName: schedule.clientName,
    clientEmail: schedule.clientEmail,
    amountCents: totalCents,
    interval: intervalLabel(intervalFromRow(schedule)),
    firstIssueDate: dateValue(schedule.firstIssueDate),
    nextIssueDate: schedule.status === 'active' ? dateValue(schedule.nextIssueDate) : null,
    lastSentAt: schedule.lastSentAt?.toISOString() ?? null,
    lastError: schedule.lastError,
    deliveries: deliveries.map((delivery) => {
      const hosted = delivery.hostedInvoiceId
        ? hostedById.get(delivery.hostedInvoiceId)
        : undefined;
      return {
        id: delivery.id,
        scheduledIssueDate: dateValue(delivery.scheduledIssueDate),
        invoiceNumber: delivery.generatedInvoiceNumber,
        hostedUrl: hosted ? canonicalUrl(hostedInvoicePath(hosted.token)) : null,
        sentAt: delivery.sentAt?.toISOString() ?? null,
        lastError: delivery.lastError,
      };
    }),
  };
}

export async function listRecurringInvoices(userId: string) {
  const schedules = await prisma.recurringInvoiceSchedule.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: MAX_SCHEDULES,
  });
  const items = await Promise.all(schedules.map((schedule) => itemForSchedule(schedule)));
  return { items: items.filter((item): item is NonNullable<typeof item> => item !== null) };
}

export async function createRecurringInvoice(user: { id: string; name: string }, input: unknown) {
  const trialState = await getTrialAccountState(user.id);
  const trialScheduleLimit = Boolean(trialState.trial && trialState.active && !trialState.paid);
  const parsed = recurringInvoiceCreateRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, errors: errorsFromValidation(parsed.error) };
  const data: RecurringInvoiceCreateRequest = parsed.data;
  if (
    !isDateOnly(data.firstIssueDate) ||
    !isDateOnly(data.draft.issueDate) ||
    !isDateOnly(data.draft.dueDate)
  ) {
    return { ok: false as const, errors: { firstIssueDate: 'Choose valid calendar dates.' } };
  }
  const invoiceErrors = validateInvoice(data.draft);
  if (Object.keys(invoiceErrors).length > 0) return { ok: false as const, errors: invoiceErrors };
  const totals = calculateInvoiceTotals(data.draft);
  if (totals.totalCents <= 0)
    return {
      ok: false as const,
      errors: { lineItems: 'The retainer total must be greater than zero.' },
    };
  let interval: RecurringInterval;
  let offset: number;
  try {
    interval = normalizeInterval(data.interval);
    offset = dueDateOffset(data.draft.issueDate, data.draft.dueDate);
  } catch (error) {
    return {
      ok: false as const,
      errors: { interval: error instanceof Error ? error.message : 'Choose a valid interval.' },
    };
  }
  const settings = await prisma.invoicePaymentSettings.findUnique({ where: { userId: user.id } });
  if (!hasSavedPaymentDestination(settings)) {
    return {
      ok: false as const,
      errors: {
        paymentMethods: 'Save at least one Pay Now destination or payment instruction first.',
      },
    };
  }
  let schedule: Awaited<ReturnType<typeof prisma.recurringInvoiceSchedule.create>>;
  try {
    schedule = await prisma.$transaction(
      async (transaction) => {
        const scheduleCount = await transaction.recurringInvoiceSchedule.count({
          where: { userId: user.id },
        });
        if (scheduleCount >= MAX_SCHEDULES) {
          throw new Error('MAX_RECURRING_SCHEDULES');
        }
        if (trialScheduleLimit) {
          const existing = await transaction.recurringInvoiceSchedule.findFirst({
            where: { userId: user.id, status: { in: ['active', 'paused'] } },
            select: { id: true },
          });
          if (existing) throw new Error('TRIAL_RECURRING_SCHEDULE_EXISTS');
        }
        return transaction.recurringInvoiceSchedule.create({
          data: {
            userId: user.id,
            clientName: data.draft.clientName.trim(),
            clientEmail: data.clientEmail,
            draft: {
              draft: data.draft,
              template: data.template,
              ...(data.language ? { language: data.language } : {}),
            },
            template: data.template,
            intervalKind: interval.kind,
            intervalValue: interval.value,
            intervalUnit: interval.unit,
            firstIssueDate: toDate(data.firstIssueDate),
            nextIssueDate: toDate(data.firstIssueDate),
            monthlyAnchorDay: Number(data.firstIssueDate.slice(8, 10)),
            dueDateOffsetDays: offset,
            invoiceNumberPrefix: data.draft.invoiceNumber.trim() || 'RET',
          },
        });
      },
      { isolationLevel: 'Serializable' },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'MAX_RECURRING_SCHEDULES') {
      return {
        ok: false as const,
        errors: { form: `You can have up to ${MAX_SCHEDULES} retainer schedules.` },
      };
    }
    if (
      message === 'TRIAL_RECURRING_SCHEDULE_EXISTS' ||
      (trialScheduleLimit &&
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2034' &&
        (await prisma.recurringInvoiceSchedule.findFirst({
          where: { userId: user.id, status: { in: ['active', 'paused'] } },
          select: { id: true },
        })))
    ) {
      return { ok: false as const, errors: { form: TRIAL_RECURRING_LIMIT_MESSAGE } };
    }
    throw error;
  }
  const item = await itemForSchedule(schedule);
  return item
    ? { ok: true as const, item }
    : { ok: false as const, errors: { form: 'Unable to save this schedule.' } };
}

export async function updateRecurringInvoiceAction(input: {
  id: string;
  userId: string;
  action: 'pause' | 'resume' | 'stop';
}) {
  const schedule = await prisma.recurringInvoiceSchedule.findFirst({
    where: { id: input.id, userId: input.userId },
  });
  if (!schedule) return { ok: false as const, status: 404, error: 'Retainer schedule not found.' };
  if (schedule.status === 'stopped' && input.action !== 'stop') {
    return {
      ok: false as const,
      status: 409,
      error: 'Stopped schedules cannot be resumed or paused.',
    };
  }
  const status =
    input.action === 'pause' ? 'paused' : input.action === 'resume' ? 'active' : 'stopped';
  const updated = await prisma.recurringInvoiceSchedule.update({
    where: { id: schedule.id },
    data: { status, lastError: null, claimLockUntil: null },
  });
  const item = await itemForSchedule(updated);
  return item
    ? { ok: true as const, item }
    : { ok: false as const, status: 500, error: 'Unable to load the updated schedule.' };
}

async function markRetry(scheduleId: string, deliveryId: string | undefined, message: string) {
  await prisma.recurringInvoiceSchedule.update({
    where: { id: scheduleId },
    data: { lastError: message, claimLockUntil: null },
  });
  if (deliveryId)
    await prisma.recurringInvoiceDelivery.update({
      where: { id: deliveryId },
      data: { lockUntil: null, lastError: message },
    });
}

export async function runRecurringInvoices(now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const schedules = await prisma.recurringInvoiceSchedule.findMany({
    where: { status: 'active', nextIssueDate: { lte: toDate(today) } },
    orderBy: { nextIssueDate: 'asc' },
    take: MAX_SCHEDULES,
  });
  const result = {
    schedules: schedules.length,
    sent: 0,
    skipped: 0,
    failed: 0,
    errors: [] as string[],
  };
  const trialStates = new Map<string, Awaited<ReturnType<typeof getTrialAccountState>>>();
  const trialScheduleChosen = new Set<string>();
  for (const original of schedules) {
    const claimed = await prisma.recurringInvoiceSchedule.updateMany({
      where: {
        id: original.id,
        status: 'active',
        OR: [{ claimLockUntil: null }, { claimLockUntil: { lte: now } }],
      },
      data: { claimLockUntil: new Date(now.getTime() + CLAIM_LOCK_MS) },
    });
    if (claimed.count !== 1) continue;
    let schedule = await prisma.recurringInvoiceSchedule.findUnique({ where: { id: original.id } });
    if (!schedule) continue;
    try {
      let trialState = trialStates.get(schedule.userId);
      if (!trialState) {
        trialState = await getTrialAccountState(schedule.userId);
        trialStates.set(schedule.userId, trialState);
      }
      const trialActive = Boolean(trialState.trial && trialState.active && !trialState.paid);
      const pro = { active: trialState.active || trialState.paid };
      if (trialActive && trialScheduleChosen.has(schedule.userId)) {
        await prisma.recurringInvoiceSchedule.update({
          where: { id: schedule.id },
          data: { lastError: TRIAL_RECURRING_LIMIT_MESSAGE, claimLockUntil: null },
        });
        result.skipped += 1;
        continue;
      }
      if (!pro.active || (trialState.trial && !trialState.paid && !trialState.active)) {
        await prisma.recurringInvoiceSchedule.update({
          where: { id: schedule.id },
          data: {
            lastError: trialState.trial
              ? 'Your PaidQuick Pro trial has ended. Pick a plan to keep this schedule running.'
              : 'Active Pro access is required to send scheduled invoices.',
            claimLockUntil: null,
          },
        });
        result.skipped += 1;
        continue;
      }
      if (trialActive) trialScheduleChosen.add(schedule.userId);
      if (trialState.trial && trialActive && !trialState.emailVerified) {
        await prisma.recurringInvoiceSchedule.update({
          where: { id: schedule.id },
          data: {
            lastError: 'Verify your email address before sending to a client.',
            claimLockUntil: null,
          },
        });
        result.skipped += 1;
        continue;
      }
      const paymentSettings = await prisma.invoicePaymentSettings.findUnique({
        where: { userId: schedule.userId },
      });
      if (!hasSavedPaymentDestination(paymentSettings)) {
        await prisma.recurringInvoiceSchedule.update({
          where: { id: schedule.id },
          data: {
            lastError:
              'Save at least one Pay Now destination or payment instruction to resume delivery.',
            claimLockUntil: null,
          },
        });
        result.skipped += 1;
        continue;
      }
      const parsed = parsedDraft(schedule.draft);
      if (!parsed) throw new Error('The saved retainer invoice draft is invalid.');
      const interval = intervalFromRow(schedule);
      const dueDates = dueOccurrences(
        dateValue(schedule.nextIssueDate),
        interval,
        today,
        schedule.monthlyAnchorDay,
        MAX_CATCH_UP_OCCURRENCES,
      );
      for (const issueDate of dueDates) {
        const delivery = await prisma.recurringInvoiceDelivery.upsert({
          where: {
            scheduleId_scheduledIssueDate: {
              scheduleId: schedule.id,
              scheduledIssueDate: toDate(issueDate),
            },
          },
          create: {
            scheduleId: schedule.id,
            scheduledIssueDate: toDate(issueDate),
            generatedInvoiceNumber: invoiceNumberForSequence(
              schedule.invoiceNumberPrefix,
              schedule.nextInvoiceSequence,
            ),
          },
          update: {},
        });
        if (delivery.sentAt) {
          await prisma.recurringInvoiceSchedule.update({
            where: { id: schedule.id },
            data: {
              nextIssueDate: toDate(
                calculateNextIssueDate(issueDate, interval, schedule.monthlyAnchorDay),
              ),
              nextInvoiceSequence: { increment: 1 },
              lastSentAt: delivery.sentAt,
              lastError: null,
            },
          });
          schedule = await prisma.recurringInvoiceSchedule.findUniqueOrThrow({
            where: { id: schedule.id },
          });
          result.skipped += 1;
          continue;
        }
        const lock = await prisma.recurringInvoiceDelivery.updateMany({
          where: {
            id: delivery.id,
            sentAt: null,
            OR: [{ lockUntil: null }, { lockUntil: { lte: now } }],
          },
          data: {
            claimedAt: now,
            lockUntil: new Date(now.getTime() + CLAIM_LOCK_MS),
            attemptCount: { increment: 1 },
          },
        });
        if (lock.count !== 1) continue;
        const generatedNumber =
          delivery.generatedInvoiceNumber ??
          invoiceNumberForSequence(schedule.invoiceNumberPrefix, schedule.nextInvoiceSequence);
        try {
          let hostedId = delivery.hostedInvoiceId;
          const existingHosted = hostedId
            ? await prisma.hostedInvoice.findFirst({
                where: { id: hostedId, userId: schedule.userId },
              })
            : null;
          if (existingHosted?.sentAt) {
            await prisma.recurringInvoiceDelivery.update({
              where: { id: delivery.id },
              data: { sentAt: existingHosted.sentAt, lockUntil: null, lastError: null },
            });
          } else {
            const draft: InvoiceDraft = {
              ...parsed.draft,
              issueDate,
              dueDate: calculateDueDate(issueDate, schedule.dueDateOffsetDays),
              invoiceNumber: generatedNumber,
            };
            if (!hostedId) {
              const created = await createHostedInvoice({
                userId: schedule.userId,
                senderName:
                  (
                    await prisma.user.findUnique({
                      where: { id: schedule.userId },
                      select: { name: true },
                    })
                  )?.name ?? 'PaidQuick sender',
                clientEmail: schedule.clientEmail,
                draft,
                template: parsed.template,
                useAutomaticNumber: false,
                ...(parsed.language ? { language: parsed.language } : {}),
              });
              hostedId = created.invoice.id;
              await prisma.recurringInvoiceDelivery.update({
                where: { id: delivery.id },
                data: {
                  hostedInvoiceId: hostedId,
                  generatedInvoiceNumber: created.invoice.invoiceNumber,
                },
              });
            }
            await sendHostedInvoice({ invoiceId: hostedId, recurring: true });
            await prisma.recurringInvoiceDelivery.update({
              where: { id: delivery.id },
              data: { sentAt: new Date(), lockUntil: null, lastError: null },
            });
          }
          await prisma.recurringInvoiceSchedule.update({
            where: { id: schedule.id },
            data: {
              nextIssueDate: toDate(
                calculateNextIssueDate(issueDate, interval, schedule.monthlyAnchorDay),
              ),
              nextInvoiceSequence: { increment: 1 },
              lastSentAt: new Date(),
              lastError: null,
            },
          });
          schedule = await prisma.recurringInvoiceSchedule.findUniqueOrThrow({
            where: { id: schedule.id },
          });
          result.sent += 1;
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'Scheduled invoice delivery failed.';
          await markRetry(schedule.id, delivery.id, message);
          result.failed += 1;
          result.errors.push(`${schedule.id}/${issueDate}: ${message}`);
          break;
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Recurring invoice run failed.';
      await markRetry(schedule.id, undefined, message);
      result.failed += 1;
      result.errors.push(`${schedule.id}: ${message}`);
    } finally {
      await prisma.recurringInvoiceSchedule.updateMany({
        where: { id: schedule.id },
        data: { claimLockUntil: null },
      });
    }
  }
  return result;
}
