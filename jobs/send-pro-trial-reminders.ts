// @polsia:user-owned — hourly, idempotent sender for trial lifecycle emails.

import { randomUUID } from 'node:crypto';
import type { ProTrialReminderKind } from '@prisma/client';
import { getProTrialLengthDays } from '@/lib/business/pro';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import {
  proTrialDayOneEmail,
  proTrialDayThreeEmail,
  proTrialEndedEmail,
  proTrialTwoDaysLeftEmail,
} from '@/lib/email/templates';
import { getSubscriptionStatus } from '@/lib/stripe-billing/client';

const DAY_MS = 24 * 60 * 60 * 1000;
const dayOne: ProTrialReminderKind = 'day_1';
const dayThree: ProTrialReminderKind = 'day_3';
const dayFive: ProTrialReminderKind = 'day_5';
const daySeven: ProTrialReminderKind = 'day_7';

async function enqueueDueReminders(now: Date): Promise<void> {
  const oneDayAgo = new Date(now.getTime() - DAY_MS);
  const twoDaysAgo = new Date(now.getTime() - 2 * DAY_MS);
  const threeDaysAgo = new Date(now.getTime() - 3 * DAY_MS);
  const fourDaysAgo = new Date(now.getTime() - 4 * DAY_MS);
  const fiveDaysAgo = new Date(now.getTime() - 5 * DAY_MS);
  const twoDaysFromNow = new Date(now.getTime() + 2 * DAY_MS);
  const sevenDaysAgo = new Date(now.getTime() - 7 * DAY_MS);

  const [dayOneTrials, dayThreeTrials, dayFiveTrials, daySevenTrials] = await Promise.all([
    prisma.proTrial.findMany({
      where: {
        startedAt: { gt: twoDaysAgo, lte: oneDayAgo },
        endsAt: { gt: now },
        reminders: { none: { kind: dayOne } },
      },
      select: { id: true },
      take: 500,
    }),
    prisma.proTrial.findMany({
      where: {
        startedAt: { gt: fourDaysAgo, lte: threeDaysAgo },
        endsAt: { gt: now },
        reminders: { none: { kind: dayThree } },
      },
      select: { id: true },
      take: 500,
    }),
    // "Two days left": keyed to the trial end so 14-day referral trials are reminded on time.
    prisma.proTrial.findMany({
      where: {
        startedAt: { lte: fiveDaysAgo },
        endsAt: { gt: now, lte: twoDaysFromNow },
        reminders: { none: { kind: dayFive } },
      },
      select: { id: true },
      take: 500,
    }),
    prisma.proTrial.findMany({
      where: {
        startedAt: { lte: sevenDaysAgo },
        endsAt: { lte: now },
        reminders: { none: { kind: daySeven } },
      },
      select: { id: true },
      take: 500,
    }),
  ]);

  await Promise.all([
    prisma.proTrialReminder.createMany({
      data: dayOneTrials.map(({ id }) => ({ trialId: id, kind: dayOne })),
      skipDuplicates: true,
    }),
    prisma.proTrialReminder.createMany({
      data: dayThreeTrials.map(({ id }) => ({ trialId: id, kind: dayThree })),
      skipDuplicates: true,
    }),
    prisma.proTrialReminder.createMany({
      data: dayFiveTrials.map(({ id }) => ({ trialId: id, kind: dayFive })),
      skipDuplicates: true,
    }),
    prisma.proTrialReminder.createMany({
      data: daySevenTrials.map(({ id }) => ({ trialId: id, kind: daySeven })),
      skipDuplicates: true,
    }),
  ]);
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
      if (reminder.trial.convertedAt) {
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
            : reminder.kind === dayFive
              ? proTrialTwoDaysLeftEmail({ endsAt: reminder.trial.endsAt, trialDays })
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
