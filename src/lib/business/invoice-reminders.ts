// @polsia:user-owned — server-only reminder delivery orchestration.
import 'server-only';

import { z } from 'zod';
import { canonicalUrl, hostedInvoicePath } from '@/lib/business/canonical-url';
import { isFreePlanInvoice } from '@/lib/business/free-account';
import { assertInvoicePaymentInstructionsResolved } from '@/lib/business/hosted-invoice-delivery';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import {
  addUtcDays,
  DEFAULT_REMINDER_BODY,
  DEFAULT_REMINDER_SUBJECT,
  dueReminderKinds,
  extractDueDate,
  isReminderEnabled,
  REMINDER_OCCURRENCES,
  reminderIsEligible,
  substituteReminderPlaceholders,
} from '@/lib/business/invoice-reminder-rules';
import {
  getTrialAccountState,
  pauseTrialReminders,
  releaseTrialUsage,
  reserveTrialUsage,
  resumeTrialReminders,
  TrialUsageError,
} from '@/lib/business/pro-trial-usage';
import { recordProductEvent } from '@/lib/business/product-events';
import { resolveSavedClientRecipient } from '@/lib/business/saved-client-recipient';
import { normalizeTimeZone } from '@/lib/business/time-zones';
import type {
  InvoiceReminderKind,
  InvoiceReminderSettingsPayload,
} from '@/lib/contracts/invoice-reminders';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { invoiceReminderEmail } from '@/lib/email/templates';
import { documentSpecSchema } from '@/lib/pdf/schema';

const CLAIM_LOCK_MS = 10 * 60 * 1000;
const recipientEmailSchema = z.string().trim().email();

const defaultSettings: InvoiceReminderSettingsPayload = {
  paused: false,
  threeDaysBeforeEnabled: true,
  dueDateEnabled: true,
  overdueThreeDaysEnabled: true,
  overdueSevenDaysEnabled: true,
  overdueFourteenDaysEnabled: true,
  subjectTemplate: DEFAULT_REMINDER_SUBJECT,
  bodyTemplate: DEFAULT_REMINDER_BODY,
};

export function getDefaultInvoiceReminderSettings(): InvoiceReminderSettingsPayload {
  return { ...defaultSettings };
}

async function claimDelivery(input: {
  invoiceId: string;
  userId: string;
  kind: InvoiceReminderKind;
  targetDate: string;
}): Promise<boolean> {
  const now = new Date();
  await prisma.invoiceReminderDelivery.upsert({
    where: { invoiceId_kind: { invoiceId: input.invoiceId, kind: input.kind } },
    create: {
      invoiceId: input.invoiceId,
      userId: input.userId,
      kind: input.kind,
      targetDate: input.targetDate,
    },
    update: { targetDate: input.targetDate, userId: input.userId },
  });
  const result = await prisma.invoiceReminderDelivery.updateMany({
    where: {
      invoiceId: input.invoiceId,
      kind: input.kind,
      sentAt: null,
      OR: [{ lockUntil: null }, { lockUntil: { lte: now } }],
    },
    data: {
      claimedAt: now,
      lockUntil: new Date(now.getTime() + CLAIM_LOCK_MS),
      attemptedAt: now,
      attemptCount: { increment: 1 },
    },
  });
  return result.count === 1;
}

function settingsFromRow(
  row: Awaited<ReturnType<typeof prisma.invoiceReminderSettings.findUnique>>,
): InvoiceReminderSettingsPayload {
  if (!row) return getDefaultInvoiceReminderSettings();
  return {
    paused: row.paused,
    threeDaysBeforeEnabled: row.threeDaysBeforeEnabled,
    dueDateEnabled: row.dueDateEnabled,
    overdueThreeDaysEnabled: row.overdueThreeDaysEnabled,
    overdueSevenDaysEnabled: row.overdueSevenDaysEnabled,
    overdueFourteenDaysEnabled: row.overdueFourteenDaysEnabled,
    subjectTemplate: row.subjectTemplate,
    bodyTemplate: row.bodyTemplate,
  };
}

export async function sendInvoiceReminders(now = new Date()): Promise<{
  invoices: number;
  sent: number;
  skipped: number;
  failed: number;
  errors: string[];
}> {
  const invoices = await prisma.hostedInvoice.findMany({ where: { sentAt: { not: null } } });
  const trialStates = new Map<string, Awaited<ReturnType<typeof getTrialAccountState>>>();
  const pausedUsers = new Set<string>();
  const resumedUsers = new Set<string>();
  const result = {
    invoices: invoices.length,
    sent: 0,
    skipped: 0,
    failed: 0,
    errors: [] as string[],
  };

  for (const invoice of invoices) {
    try {
      let trialState = trialStates.get(invoice.userId);
      if (!trialState) {
        trialState = await getTrialAccountState(invoice.userId);
        trialStates.set(invoice.userId, trialState);
      }
      if (trialState.trial && trialState.paid && !resumedUsers.has(invoice.userId)) {
        await resumeTrialReminders(invoice.userId);
        resumedUsers.add(invoice.userId);
      }
      if (
        trialState.trial &&
        !trialState.paid &&
        (trialState.converted || trialState.trial.endsAt <= now)
      ) {
        if (!trialState.billingKnown) {
          result.skipped += 1;
          continue;
        }
        if (!pausedUsers.has(invoice.userId)) {
          await pauseTrialReminders(invoice.userId, now);
          pausedUsers.add(invoice.userId);
        }
        result.skipped += 1;
        continue;
      }

      // Automatic reminders are Pro: invoices saved by a free account never get them.
      if (isFreePlanInvoice(invoice.sourceDraft)) {
        result.skipped += 1;
        continue;
      }
      const document = documentSpecSchema.safeParse(invoice.documentSpec);
      const dueDate = document.success ? extractDueDate(document.data.meta) : null;
      if (
        !document.success ||
        !dueDate ||
        !invoice.sentAt ||
        (document.data.totalCents ?? 0) <= 0
      ) {
        result.skipped += 1;
        continue;
      }

      const settingsRow = await prisma.invoiceReminderSettings.findUnique({
        where: { invoiceId: invoice.id },
      });
      const settings = settingsFromRow(settingsRow);
      if (settingsRow?.unsubscribedAt || settings.paused || settingsRow?.trialPausedAt) {
        result.skipped += 1;
        continue;
      }
      const ownerDefaults = await prisma.invoiceDefaults.findUnique({
        where: { userId: invoice.userId },
        select: { timeZone: true },
      });
      const timeZone = normalizeTimeZone(ownerDefaults?.timeZone);
      const dueKinds = dueReminderKinds(dueDate, settings, now, timeZone);
      if (dueKinds.length === 0) {
        result.skipped += 1;
        continue;
      }

      const financials = await getHostedInvoiceFinancials(invoice, now);
      assertInvoicePaymentInstructionsResolved({
        notes: financials.baseDocument.notes,
        instructions: financials.payments.instructions,
      });
      const totalCents = financials.totalCents;
      const paymentData = financials.payments;
      if (
        !reminderIsEligible({
          sentAt: invoice.sentAt,
          totalCents,
          paidCents: paymentData.summary.paidCents,
          paused: settings.paused,
          enabled: true,
        })
      ) {
        result.skipped += 1;
        continue;
      }

      let sentForInvoice = false;
      let failedForInvoice = false;
      for (const kind of dueKinds) {
        const occurrence = REMINDER_OCCURRENCES.find((item) => item.kind === kind);
        if (!occurrence) continue;
        const targetDateValue = addUtcDays(dueDate, occurrence.daysFromDue);
        if (!targetDateValue) continue;
        const existing = await prisma.invoiceReminderDelivery.findUnique({
          where: { invoiceId_kind: { invoiceId: invoice.id, kind } },
        });
        if (existing?.sentAt) continue;
        if (
          !isReminderEnabled(settings, kind) ||
          !(await claimDelivery({
            invoiceId: invoice.id,
            userId: invoice.userId,
            kind,
            targetDate: targetDateValue,
          }))
        ) {
          continue;
        }

        try {
          const latestFinancials = await getHostedInvoiceFinancials(invoice, now);
          const latestPaymentData = latestFinancials.payments;
          if (latestPaymentData.summary.remainingCents <= 0) {
            await prisma.invoiceReminderDelivery.update({
              where: { invoiceId_kind: { invoiceId: invoice.id, kind } },
              data: { lockUntil: null, lastError: 'Invoice is paid; reminder not sent.' },
            });
            result.skipped += 1;
            break;
          }

          const recipient = await resolveSavedClientRecipient({
            userId: invoice.userId,
            clientName: invoice.clientName,
            snapshotEmail: invoice.clientEmail,
            savedClientId: invoice.savedClientId,
          });
          const parsedRecipient = recipientEmailSchema.safeParse(recipient.email);
          if (!parsedRecipient.success) {
            throw new Error('The invoice client does not have a usable email address.');
          }
          const sendSettingsRow = await prisma.invoiceReminderSettings.findUnique({
            where: { invoiceId: invoice.id },
          });
          if (
            sendSettingsRow?.unsubscribedAt ||
            !isReminderEnabled(sendSettingsRow ? settingsFromRow(sendSettingsRow) : settings, kind)
          ) {
            await prisma.invoiceReminderDelivery.update({
              where: { invoiceId_kind: { invoiceId: invoice.id, kind } },
              data: {
                lockUntil: null,
                lastError: 'Automatic reminders are disabled for this invoice.',
              },
            });
            result.skipped += 1;
            continue;
          }

          const hostedUrl = canonicalUrl(hostedInvoicePath(invoice.token));
          const optOutUrl = canonicalUrl(
            `/api/invoice-reminders/opt-out?token=${encodeURIComponent(invoice.token)}`,
          );
          const remainingCents = latestPaymentData.summary.remainingCents;
          const values = {
            clientName: invoice.clientName,
            senderName: invoice.senderName,
            invoiceNumber: invoice.invoiceNumber,
            amount: new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: latestFinancials.currency,
            }).format(remainingCents / 100),
            dueDate,
            hostedUrl,
          };
          const reservation = await reserveTrialUsage(invoice.userId, 'reminder');
          try {
            await sendAcceptedEmail({
              to: parsedRecipient.data,
              ...invoiceReminderEmail({
                kind,
                senderName: invoice.senderName,
                clientName: invoice.clientName,
                invoiceNumber: invoice.invoiceNumber,
                amountCents: remainingCents,
                currency: latestFinancials.currency,
                dueDate,
                hostedUrl,
                optOutUrl,
                subjectTemplate: substituteReminderPlaceholders(settings.subjectTemplate, values),
                bodyTemplate: substituteReminderPlaceholders(settings.bodyTemplate, values),
                trialAttribution: reservation.reserved,
                language: invoice.language === 'es' ? 'es' : 'en',
              }),
            });
          } catch (error) {
            await releaseTrialUsage(reservation);
            throw error;
          }
          await prisma.invoiceReminderDelivery.update({
            where: { invoiceId_kind: { invoiceId: invoice.id, kind } },
            data: { sentAt: new Date(), lockUntil: null, lastError: null },
          });
          try {
            await recordProductEvent(
              { event: 'reminder_sent', dedupeHint: `${invoice.id}:${kind}` },
              invoice.userId,
            );
          } catch {
            // A telemetry failure must not turn a successfully sent reminder into a failure.
          }
          result.sent += 1;
          sentForInvoice = true;
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Reminder email failed.';
          await prisma.invoiceReminderDelivery.update({
            where: { invoiceId_kind: { invoiceId: invoice.id, kind } },
            data: { lockUntil: null, lastError: message },
          });
          if (error instanceof TrialUsageError) {
            result.skipped += 1;
          } else {
            result.failed += 1;
            failedForInvoice = true;
            result.errors.push(`${invoice.id}/${kind}: ${message}`);
          }
        }
      }
      if (!sentForInvoice && !failedForInvoice) result.skipped += 1;
    } catch (error) {
      result.failed += 1;
      result.errors.push(
        `${invoice.id}: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  return result;
}
