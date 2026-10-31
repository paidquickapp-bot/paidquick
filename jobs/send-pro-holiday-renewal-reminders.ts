// @polsia:user-owned — daily, idempotent reminders for legacy recurring annual subscribers
// (the earlier "Holiday Deal annual" Stripe plan, matched by its original name).

import { randomUUID } from 'node:crypto';
import { isWithinProRenewalReminderWindow, PRO_HOLIDAY_ANNUAL_PLAN_NAME } from '@/lib/business/pro';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { proHolidayAnnualRenewalEmail } from '@/lib/email/templates';
import { getSubscriptionStatus } from '@/lib/stripe-billing/client';

async function enqueueUpcomingRenewals(now: Date): Promise<void> {
  let cursorId: string | undefined;
  for (;;) {
    const subscribers = await prisma.proHolidayAnnualSubscriber.findMany({
      orderBy: { id: 'asc' },
      take: 100,
      ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
    });
    if (subscribers.length === 0) return;
    cursorId = subscribers[subscribers.length - 1]?.id;

    const users = await prisma.user.findMany({
      where: { id: { in: subscribers.map((subscriber) => subscriber.userId) } },
      select: { id: true, email: true },
    });
    const due: Array<{ userId: string; renewalAt: Date }> = [];
    for (const user of users) {
      let billing: Awaited<ReturnType<typeof getSubscriptionStatus>>;
      try {
        billing = await getSubscriptionStatus({ email: user.email });
      } catch {
        continue;
      }
      if (
        !billing.active ||
        billing.status !== 'active' ||
        billing.plan !== PRO_HOLIDAY_ANNUAL_PLAN_NAME ||
        !billing.current_period_end
      ) {
        continue;
      }
      const renewalAt = new Date(billing.current_period_end);
      if (Number.isNaN(renewalAt.getTime()) || !isWithinProRenewalReminderWindow(renewalAt, now)) {
        continue;
      }
      due.push({ userId: user.id, renewalAt });
    }

    if (due.length > 0) {
      await prisma.proHolidayAnnualRenewalReminder.createMany({ data: due, skipDuplicates: true });
    }
    if (subscribers.length < 100) return;
  }
}

async function sendPendingRenewalReminders(now: Date): Promise<number> {
  const pending = await prisma.proHolidayAnnualRenewalReminder.findMany({
    where: {
      sentAt: null,
      OR: [{ lockedUntil: null }, { lockedUntil: { lte: now } }],
    },
    orderBy: { createdAt: 'asc' },
    take: 500,
  });
  let failures = 0;

  for (const reminder of pending) {
    const lockToken = randomUUID();
    const claimed = await prisma.proHolidayAnnualRenewalReminder.updateMany({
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
      const user = await prisma.user.findUnique({
        where: { id: reminder.userId },
        select: { email: true },
      });
      if (!user) throw new Error('subscription owner no longer exists');
      await sendAcceptedEmail({
        to: user.email,
        ...proHolidayAnnualRenewalEmail({ renewalAt: reminder.renewalAt }),
      });
      await prisma.proHolidayAnnualRenewalReminder.updateMany({
        where: { id: reminder.id, lockToken, sentAt: null },
        data: { sentAt: new Date(), lockToken: null, lockedUntil: null, lastError: null },
      });
    } catch {
      failures += 1;
      await prisma.proHolidayAnnualRenewalReminder.updateMany({
        where: { id: reminder.id, lockToken, sentAt: null },
        data: { lockToken: null, lockedUntil: null, lastError: 'delivery failed' },
      });
    }
  }

  return failures;
}

async function main(): Promise<void> {
  const now = new Date();
  await enqueueUpcomingRenewals(now);
  const failures = await sendPendingRenewalReminders(now);
  if (failures > 0)
    throw new Error(`${failures} PaidQuick Pro renewal reminder(s) could not be sent`);
}

main()
  .catch((error: unknown) => {
    console.error(
      'pro-holiday-renewal-reminders failed:',
      error instanceof Error ? error.message : 'unknown error',
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
