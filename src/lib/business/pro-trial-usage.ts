// @polsia:user-owned — atomic Pro trial send and reminder limits.

import 'server-only';

import { getBillingStatus } from '@/lib/business/billing-status';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import {
  DEFAULT_REMINDER_BODY,
  DEFAULT_REMINDER_SUBJECT,
  extractDueDate,
  REMINDER_OCCURRENCES,
} from '@/lib/business/invoice-reminder-rules';
import { isHolidayAnnualAccessActive } from '@/lib/business/pro';
import { getProTrial } from '@/lib/business/pro-trial';
import {
  TRIAL_EMAIL_VERIFICATION_MESSAGE,
  TRIAL_SEND_CAP_MESSAGE,
} from '@/lib/contracts/pro-trial';
import { prisma } from '@/lib/db';
import { documentSpecSchema } from '@/lib/pdf/schema';

export const TRIAL_SEND_LIMIT = 10;
export const TRIAL_REMINDER_LIMIT = 20;
export const TRIAL_REMINDER_CAP_MESSAGE =
  "You've used your 20 trial reminders. Pick a plan to keep them going.";
export const TRIAL_RECURRING_LIMIT_MESSAGE =
  'Your trial includes one recurring invoice. Keep this schedule, or pick a plan to add another.';

export class TrialUsageError extends Error {
  readonly status: number;
  readonly code: 'send_cap' | 'reminder_cap' | 'email_unverified' | 'trial_ended';

  constructor(
    message: string,
    code: TrialUsageError['code'],
    status = code === 'trial_ended' ? 403 : 409,
  ) {
    super(message);
    this.name = 'TrialUsageError';
    this.status = status;
    this.code = code;
  }
}

export interface TrialUsageReservation {
  trialId: string | null;
  kind: 'send' | 'reminder';
  reserved: boolean;
  /** False for a resend of a document already counted: nothing to give back on failure. */
  counted?: boolean;
}

export interface TrialAccountState {
  trial: Awaited<ReturnType<typeof getProTrial>>;
  active: boolean;
  paid: boolean;
  converted: boolean;
  billingKnown: boolean;
  emailVerified: boolean;
}

async function billingState(email: string): Promise<{ paid: boolean; known: boolean }> {
  try {
    const status = await getBillingStatus({ email });
    return { paid: status.active, known: true };
  } catch {
    return { paid: false, known: false };
  }
}

export async function getTrialAccountState(userId: string): Promise<TrialAccountState> {
  const [trial, user, qaAccount, holidayPurchase] = await Promise.all([
    getProTrial(userId),
    prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerified: true } }),
    prisma.qaUserAccount.findUnique({ where: { userId }, select: { kind: true } }),
    prisma.proHolidayAnnualPurchase.findUnique({
      where: { userId },
      select: { accessStartsAt: true, accessEndsAt: true },
    }),
  ]);
  if (!user) throw new Error('Trial account no longer exists.');
  const holidayAnnualAccessActive = Boolean(
    holidayPurchase &&
      isHolidayAnnualAccessActive(
        holidayPurchase.accessStartsAt,
        holidayPurchase.accessEndsAt,
        new Date(),
      ),
  );
  const billing =
    qaAccount?.kind === 'pro_business'
      ? { paid: true, known: true }
      : qaAccount?.kind === 'free_user'
        ? { paid: false, known: true }
        : await billingState(user.email);
  const paid = billing.paid || holidayAnnualAccessActive;
  const converted = paid || Boolean(trial?.convertedAt);
  if (trial && paid && !trial.convertedAt) {
    await prisma.proTrial.updateMany({
      where: { id: trial.id, convertedAt: null },
      data: { convertedAt: new Date() },
    });
  }
  return {
    trial,
    active: Boolean(trial && trial.endsAt.getTime() > Date.now() && !converted),
    paid,
    converted,
    billingKnown: billing.known || holidayAnnualAccessActive || Boolean(trial?.convertedAt),
    emailVerified: user.emailVerified,
  };
}

async function sentUsage(userId: string, kind: 'send' | 'reminder', startedAt: Date) {
  const sentAt = { not: null, gte: startedAt };
  if (kind === 'send') {
    const [estimates, invoices] = await Promise.all([
      prisma.estimate.count({ where: { userId, sentAt } }),
      prisma.hostedInvoice.count({ where: { userId, sentAt } }),
    ]);
    return estimates + invoices;
  }
  const [scheduled, manual] = await Promise.all([
    prisma.invoiceReminderDelivery.count({ where: { userId, sentAt } }),
    prisma.invoiceManualReminderDelivery.count({ where: { userId, sentAt } }),
  ]);
  return scheduled + manual;
}

export async function trialUsageCounts(
  userId: string,
  trial: NonNullable<TrialAccountState['trial']>,
) {
  const [historicalSends, historicalReminders] = await Promise.all([
    sentUsage(userId, 'send', trial.startedAt),
    sentUsage(userId, 'reminder', trial.startedAt),
  ]);
  const sendCount = Math.max(trial.sendCount, historicalSends);
  const reminderCount = Math.max(trial.reminderCount, historicalReminders);
  if (sendCount >= TRIAL_SEND_LIMIT && !trial.capReachedAt) {
    await prisma.proTrial.updateMany({
      where: { id: trial.id, capReachedAt: null },
      data: { capReachedAt: new Date() },
    });
  }
  return { sendCount, reminderCount };
}

export async function reserveTrialUsage(
  userId: string,
  kind: 'send' | 'reminder',
  options: { alreadySent?: boolean } = {},
): Promise<TrialUsageReservation> {
  const state = await getTrialAccountState(userId);
  const { trial } = state;
  if (!trial || state.paid) return { trialId: null, kind, reserved: false };
  if (state.converted || trial.endsAt.getTime() <= Date.now()) {
    throw new TrialUsageError('Your PaidQuick Pro trial has ended.', 'trial_ended');
  }
  if (!state.emailVerified) {
    throw new TrialUsageError(TRIAL_EMAIL_VERIFICATION_MESSAGE, 'email_unverified', 403);
  }
  // Each estimate, invoice or change order counts once: sending the same document again (for
  // example when a client lost the email) never uses another of the 10 trial sends.
  if (kind === 'send' && options.alreadySent) {
    return { trialId: trial.id, kind, reserved: true, counted: false };
  }

  const field = kind === 'send' ? 'sendCount' : 'reminderCount';
  const limit = kind === 'send' ? TRIAL_SEND_LIMIT : TRIAL_REMINDER_LIMIT;
  const capMessage = kind === 'send' ? TRIAL_SEND_CAP_MESSAGE : TRIAL_REMINDER_CAP_MESSAGE;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const current = await prisma.proTrial.findUnique({ where: { id: trial.id } });
    if (!current || current.endsAt.getTime() <= Date.now()) {
      throw new TrialUsageError('Your PaidQuick Pro trial has ended.', 'trial_ended');
    }
    const baseline = Math.max(current[field], await sentUsage(userId, kind, trial.startedAt));
    if (baseline >= limit)
      throw new TrialUsageError(capMessage, kind === 'send' ? 'send_cap' : 'reminder_cap');

    const nextCount = baseline + 1;
    const update = await prisma.proTrial.updateMany({
      where: { id: current.id, [field]: current[field], endsAt: { gt: new Date() } },
      data: { [field]: nextCount },
    });
    if (update.count !== 1) continue;
    if (kind === 'send' && nextCount >= TRIAL_SEND_LIMIT) {
      await prisma.proTrial.updateMany({
        where: { id: current.id, sendCount: { gte: TRIAL_SEND_LIMIT }, capReachedAt: null },
        data: { capReachedAt: new Date() },
      });
    }
    return { trialId: current.id, kind, reserved: true };
  }
  throw new Error('Trial usage could not be reserved. Please try again.');
}

export async function releaseTrialUsage(reservation: TrialUsageReservation): Promise<void> {
  if (!reservation.trialId || !reservation.reserved || reservation.counted === false) return;
  const field = reservation.kind === 'send' ? 'sendCount' : 'reminderCount';
  await prisma.proTrial.updateMany({
    where: { id: reservation.trialId, [field]: { gt: 0 } },
    data: { [field]: { decrement: 1 } },
  });
  if (reservation.kind === 'send') {
    const trial = await prisma.proTrial.findUnique({
      where: { id: reservation.trialId },
      select: { sendCount: true },
    });
    if (trial && trial.sendCount < TRIAL_SEND_LIMIT) {
      await prisma.proTrial.updateMany({
        where: { id: reservation.trialId },
        data: { capReachedAt: null },
      });
    }
  }
}

export async function pauseTrialReminders(userId: string, now = new Date()): Promise<void> {
  const invoices = await prisma.hostedInvoice.findMany({
    where: { userId, sentAt: { not: null } },
    select: { id: true, userId: true },
  });
  for (const invoice of invoices) {
    const settings = await prisma.invoiceReminderSettings.findUnique({
      where: { invoiceId: invoice.id },
      select: { paused: true, unsubscribedAt: true, trialPausedAt: true },
    });
    if (settings?.paused || settings?.unsubscribedAt || settings?.trialPausedAt) continue;
    await prisma.invoiceReminderSettings.upsert({
      where: { invoiceId: invoice.id },
      create: {
        invoiceId: invoice.id,
        userId,
        subjectTemplate: DEFAULT_REMINDER_SUBJECT,
        bodyTemplate: DEFAULT_REMINDER_BODY,
        trialPausedAt: now,
      },
      update: { trialPausedAt: now },
    });
  }
}

export async function resumeTrialReminders(userId: string): Promise<void> {
  await prisma.invoiceReminderSettings.updateMany({
    where: { userId, trialPausedAt: { not: null } },
    data: { trialPausedAt: null },
  });
}

export async function countPausedTrialReminders(userId: string): Promise<number> {
  const settings = await prisma.invoiceReminderSettings.findMany({
    where: { userId, trialPausedAt: { not: null }, paused: false, unsubscribedAt: null },
  });
  if (settings.length === 0) return 0;
  const invoiceIds = settings.map((item) => item.invoiceId);
  const [invoices, deliveries] = await Promise.all([
    prisma.hostedInvoice.findMany({
      where: { id: { in: invoiceIds }, userId, sentAt: { not: null } },
    }),
    prisma.invoiceReminderDelivery.findMany({
      where: { invoiceId: { in: invoiceIds }, userId },
      select: { invoiceId: true, kind: true, sentAt: true },
    }),
  ]);
  const settingsByInvoice = new Map(settings.map((item) => [item.invoiceId, item]));
  const sentKinds = new Set(
    deliveries.filter((item) => item.sentAt).map((item) => `${item.invoiceId}:${item.kind}`),
  );
  let count = 0;
  for (const invoice of invoices) {
    const row = settingsByInvoice.get(invoice.id);
    if (!row) continue;
    const document = documentSpecSchema.safeParse(invoice.documentSpec);
    const dueDate = document.success ? extractDueDate(document.data.meta) : null;
    if (!document.success || !dueDate) continue;
    try {
      const financials = await getHostedInvoiceFinancials(invoice);
      if (financials.payments.summary.remainingCents <= 0) continue;
    } catch {
      continue;
    }
    for (const occurrence of REMINDER_OCCURRENCES) {
      const enabled = row[occurrence.enabledKey];
      if (enabled && !sentKinds.has(`${invoice.id}:${occurrence.kind}`)) count += 1;
    }
  }
  return count;
}
