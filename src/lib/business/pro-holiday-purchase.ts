// @polsia:user-owned — idempotent fulfillment for the Holiday one-time offer.

import 'server-only';

import { getHolidayAnnualAccessWindow } from '@/lib/business/pro';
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
    return byUser;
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
