// @polsia:user-owned — idempotent fulfillment for the one-time prepaid Pro year.
// Table and model names keep their original "Holiday" naming because production data exists.

import 'server-only';

import {
  canBuyAnotherProYear,
  getHolidayAnnualAccessWindow,
  getProYearlyRenewalAccessWindow,
  PRO_YEARLY_PREPAID_CHECKOUT_NAME,
  PRO_YEARLY_PRICE_USD,
} from '@/lib/business/pro';
import { prisma } from '@/lib/db';

export async function grantHolidayAnnualPurchase(input: {
  userId: string;
  checkoutSessionId: string;
  paidAt: Date;
  paymentEventId?: number;
}) {
  const bySession = await prisma.proHolidayAnnualPurchase.findUnique({
    where: { checkoutSessionId: input.checkoutSessionId },
  });
  if (bySession) {
    if (input.paymentEventId !== undefined && bySession.paymentEventId === null) {
      await prisma.proHolidayAnnualPurchase.updateMany({
        where: { id: bySession.id, paymentEventId: null },
        data: { paymentEventId: input.paymentEventId },
      });
      return prisma.proHolidayAnnualPurchase.findUniqueOrThrow({ where: { id: bySession.id } });
    }
    return bySession;
  }

  const byUser = await prisma.proHolidayAnnualPurchase.findUnique({
    where: { userId: input.userId },
  });
  if (byUser) {
    if (
      input.paymentEventId !== undefined &&
      byUser.checkoutSessionId === input.checkoutSessionId &&
      byUser.paymentEventId === null
    ) {
      await prisma.proHolidayAnnualPurchase.updateMany({
        where: { id: byUser.id, paymentEventId: null },
        data: { paymentEventId: input.paymentEventId },
      });
      return prisma.proHolidayAnnualPurchase.findUniqueOrThrow({ where: { id: byUser.id } });
    }
    // A different, newer checkout is another prepaid year. The table keeps one row per user,
    // so the existing row's window is extended instead of inserting a second row. Older
    // sessions (for example a revisited success link) and payments made outside the renewal
    // window never extend access.
    if (
      input.paidAt.getTime() <= byUser.paidAt.getTime() ||
      !canBuyAnotherProYear(byUser.accessEndsAt, input.paidAt)
    ) {
      return byUser;
    }
    const access = getProYearlyRenewalAccessWindow(byUser, input.paidAt);
    const renewed = await prisma.proHolidayAnnualPurchase.updateMany({
      // Matching the previous session makes concurrent fulfilment of one payment extend once.
      where: { id: byUser.id, checkoutSessionId: byUser.checkoutSessionId },
      data: {
        checkoutSessionId: input.checkoutSessionId,
        paymentEventId: input.paymentEventId ?? null,
        offerLabel: PRO_YEARLY_PREPAID_CHECKOUT_NAME,
        paymentType: 'one_time',
        amountCents: PRO_YEARLY_PRICE_USD * 100,
        paidAt: input.paidAt,
        accessStartsAt: access.accessStartsAt,
        accessEndsAt: access.accessEndsAt,
      },
    });
    if (renewed.count === 1) {
      // Reminders are unique per purchase row and kind; clear them so the new end date
      // gets its own 30-day and 7-day reminders.
      await prisma.proHolidayAnnualAccessReminder.deleteMany({ where: { purchaseId: byUser.id } });
    }
    return prisma.proHolidayAnnualPurchase.findUniqueOrThrow({ where: { id: byUser.id } });
  }

  const trial = await prisma.proTrial.findUnique({
    where: { userId: input.userId },
    select: { startedAt: true, endsAt: true },
  });
  const access = getHolidayAnnualAccessWindow(input.paidAt, trial);

  try {
    return await prisma.proHolidayAnnualPurchase.create({
      data: {
        userId: input.userId,
        checkoutSessionId: input.checkoutSessionId,
        ...(input.paymentEventId !== undefined ? { paymentEventId: input.paymentEventId } : {}),
        offerLabel: PRO_YEARLY_PREPAID_CHECKOUT_NAME,
        amountCents: PRO_YEARLY_PRICE_USD * 100,
        paidAt: input.paidAt,
        accessStartsAt: access.accessStartsAt,
        accessEndsAt: access.accessEndsAt,
      },
    });
  } catch (error) {
    const raced = await prisma.proHolidayAnnualPurchase.findUnique({
      where: { userId: input.userId },
    });
    if (raced) return raced;
    throw error;
  }
}
