// @polsia:user-owned — daily reminders before a one-time prepaid Pro year ends.
// (Table names keep the original "Holiday" naming because production data exists.)

import { randomUUID } from 'node:crypto';
import { isWithinHolidayAnnualReminderWindow } from '@/lib/business/pro';
import { sendHolidayAnnualAccessReminder } from '@/lib/business/pro-holiday-access-reminder-delivery';
import { prisma } from '@/lib/db';
import { getSubscriptionStatus } from '@/lib/stripe-billing/client';

const reminderDays = [30, 7] as const;

async function enqueueDueReminders(now: Date): Promise<void> {
  let cursorId: string | undefined;
  for (;;) {
    const purchases = await prisma.proHolidayAnnualPurchase.findMany({
      where: { accessEndsAt: { gt: now } },
      orderBy: { id: 'asc' },
      take: 100,
      ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
    });
    if (purchases.length === 0) return;
    cursorId = purchases[purchases.length - 1]?.id;

    const due = purchases.flatMap((purchase) =>
      reminderDays.flatMap((daysBeforeEnd) =>
        isWithinHolidayAnnualReminderWindow(purchase.accessEndsAt, daysBeforeEnd, now)
          ? [
              {
                purchaseId: purchase.id,
                kind: daysBeforeEnd === 30 ? ('day_30' as const) : ('day_7' as const),
                accessEndsAt: purchase.accessEndsAt,
              },
            ]
          : [],
      ),
    );
    if (due.length > 0) {
      await prisma.proHolidayAnnualAccessReminder.createMany({ data: due, skipDuplicates: true });
    }
    if (purchases.length < 100) return;
  }
}

async function sendPendingReminders(now: Date): Promise<number> {
  const pending = await prisma.proHolidayAnnualAccessReminder.findMany({
    where: {
      sentAt: null,
      suppressedAt: null,
      OR: [{ lockedUntil: null }, { lockedUntil: { lte: now } }],
    },
    orderBy: { createdAt: 'asc' },
    take: 500,
  });
  let failures = 0;

  for (const reminder of pending) {
    const lockToken = randomUUID();
    const claimed = await prisma.proHolidayAnnualAccessReminder.updateMany({
      where: {
        id: reminder.id,
        sentAt: null,
        suppressedAt: null,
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
      const purchase = await prisma.proHolidayAnnualPurchase.findUnique({
        where: { id: reminder.purchaseId },
        select: { userId: true },
      });
      const user = purchase
        ? await prisma.user.findUnique({ where: { id: purchase.userId }, select: { email: true } })
        : null;
      if (!user) throw new Error('purchase owner no longer exists');
      let hasActiveSubscription = false;
      try {
        hasActiveSubscription = (await getSubscriptionStatus({ email: user.email })).active;
      } catch {
        // A billing-status outage does not suppress a reminder for a one-time purchase.
      }
      if (hasActiveSubscription) {
        await prisma.proHolidayAnnualAccessReminder.updateMany({
          where: { id: reminder.id, lockToken, sentAt: null },
          data: {
            suppressedAt: new Date(),
            lockToken: null,
            lockedUntil: null,
            lastError: null,
          },
        });
        continue;
      }
      const daysBeforeEnd = reminder.kind === 'day_30' ? 30 : 7;
      await sendHolidayAnnualAccessReminder({
        to: user.email,
        accessEndsAt: reminder.accessEndsAt,
        daysBeforeEnd,
      });
      await prisma.proHolidayAnnualAccessReminder.updateMany({
        where: { id: reminder.id, lockToken, sentAt: null },
        data: { sentAt: new Date(), lockToken: null, lockedUntil: null, lastError: null },
      });
    } catch {
      failures += 1;
      await prisma.proHolidayAnnualAccessReminder.updateMany({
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
  if (failures > 0) {
    throw new Error(`${failures} prepaid Pro year reminder(s) could not be sent`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(
      'pro-holiday-access-reminders failed:',
      error instanceof Error ? error.message : 'unknown error',
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
