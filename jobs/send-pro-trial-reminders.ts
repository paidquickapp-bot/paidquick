// @polsia:user-owned — hourly, idempotent sender for trial lifecycle emails.

import { randomUUID } from 'node:crypto';
import { getProTrialLengthDays } from '@/lib/business/pro';
import {
  isTrialReminderStale,
  type ProTrialReminderKind,
  trialReminderWindows,
} from '@/lib/business/pro-trial-reminder-schedule';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import {
  proTrialDayOneEmail,
  proTrialDayThreeEmail,
  proTrialEndedEmail,
  proTrialEndsSoonEmail,
  proTrialEndsTomorrowEmail,
} from '@/lib/email/templates';
import { getSubscriptionStatus } from '@/lib/stripe-billing/client';

const dayOne: ProTrialReminderKind = 'day_1';
const dayThree: ProTrialReminderKind = 'day_3';
// Kept as `day_5` (existing enum value); it is now the "trial ends tomorrow" email.
const dayFive: ProTrialReminderKind = 'day_5';
const daySeven: ProTrialReminderKind = 'day_7';
// Last-3-days countdown (with day_5 "ends tomorrow" as the third email).
const endsInThree: ProTrialReminderKind = 'ends_in_3_days';
const endsInTwo: ProTrialReminderKind = 'ends_in_2_days';
const ALL_KINDS = [dayOne, dayThree, endsInThree, endsInTwo, dayFive, daySeven] as const;

async function enqueueDueReminders(now: Date): Promise<void> {
  const windows = trialReminderWindows(now);
  const dueTrials = (kind: ProTrialReminderKind) =>
    prisma.proTrial.findMany({
      where: { ...windows[kind], reminders: { none: { kind } } },
      select: { id: true },
      take: 500,
    });

  const dueByKind = await Promise.all(
    ALL_KINDS.map(async (kind) => ({ kind, trials: await dueTrials(kind) })),
  );

  await Promise.all(
    dueByKind.map(({ kind, trials }) =>
      prisma.proTrialReminder.createMany({
        data: trials.map(({ id }) => ({ trialId: id, kind })),
        skipDuplicates: true,
      }),
    ),
  );
}

async function sendPendingReminders(now: Date): Promise<number> {
  const pending = await prisma.proTrialReminder.findMany({
    where: {
      sentAt: null,
      OR: [{ lockedUntil: null }, { lockedUntil: { lte: now } }],
    },
    include: { trial: true },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });
  let failures = 0;

  for (const reminder of pending) {
    const lockToken = randomUUID();
    const claimed = await prisma.proTrialReminder.updateMany({
      where: {
        id: reminder.id,
        sentAt: null,
        OR: [{ lockedUntil: null }, { lockedUntil: { lte: now } }],
      },
      data: {
        lockToken,
        lockedUntil: new Date(now.getTime() + 10 * 60 * 1000),
        attempts: { increment: 1 },
        lastError: null,
      },
    });
    if (claimed.count !== 1) continue;

    try {
      // Already converted, or a retried email that no longer fits (e.g. "ends tomorrow" after
      // the trial ended): mark it handled without sending, so it never goes out late.
      if (reminder.trial.convertedAt || isTrialReminderStale(reminder.kind, reminder.trial, now)) {
        await prisma.proTrialReminder.updateMany({
          where: { id: reminder.id, lockToken, sentAt: null },
          data: { sentAt: new Date(), lockToken: null, lockedUntil: null, lastError: null },
        });
        continue;
      }
      const user = await prisma.user.findUnique({
        where: { id: reminder.trial.userId },
        select: { email: true, name: true },
      });
      if (!user) throw new Error('trial account no longer exists');

      try {
        const billing = await getSubscriptionStatus({ email: user.email });
        if (billing.active) {
          await prisma.proTrialReminder.updateMany({
            where: { id: reminder.id, lockToken, sentAt: null },
            data: { sentAt: new Date(), lockToken: null, lockedUntil: null, lastError: null },
          });
          continue;
        }
      } catch {
        // Keep the existing trial lifecycle schedule when billing cannot be checked.
      }

      const trialDays = getProTrialLengthDays(reminder.trial);
      const message =
        reminder.kind === dayOne
          ? proTrialDayOneEmail({ name: user.name, trialDays })
          : reminder.kind === dayThree
            ? proTrialDayThreeEmail({ trialDays })
            : reminder.kind === endsInThree || reminder.kind === endsInTwo
              ? proTrialEndsSoonEmail({ endsAt: reminder.trial.endsAt, trialDays, now })
              : reminder.kind === dayFive
                ? proTrialEndsTomorrowEmail({ endsAt: reminder.trial.endsAt, trialDays })
                : proTrialEndedEmail({ trialDays });
      await sendAcceptedEmail({ to: user.email, ...message });
      await prisma.proTrialReminder.updateMany({
        where: { id: reminder.id, lockToken, sentAt: null },
        data: { sentAt: new Date(), lockToken: null, lockedUntil: null, lastError: null },
      });
    } catch {
      failures += 1;
      await prisma.proTrialReminder.updateMany({
        where: { id: reminder.id, lockToken, sentAt: null },
        data: { lockToken: null, lockedUntil: null, lastError: 'delivery failed' },
      });
    }
  }

  return failures;
}

async function main(): Promise<void> {
  const now = new Date();
  await enqueueDueReminders(now);
  const failures = await sendPendingReminders(now);
  if (failures > 0)
    throw new Error(`${failures} PaidQuick Pro trial reminder(s) could not be sent`);
}

main()
  .catch((error: unknown) => {
    console.error(
      'pro-trial-reminders failed:',
      error instanceof Error ? error.message : 'unknown error',
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
