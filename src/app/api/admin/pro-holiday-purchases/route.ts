// @polsia:user-owned — admin-only report for one-time prepaid Pro year purchases.

import 'server-only';

import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { proHolidayPurchaseReportSchema } from '@/lib/contracts/pro-holiday-purchases';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const purchases = await prisma.proHolidayAnnualPurchase.findMany({
    orderBy: { paidAt: 'desc' },
    take: 500,
  });
  const users = await prisma.user.findMany({
    where: { id: { in: purchases.map((purchase) => purchase.userId) } },
    select: { id: true, email: true },
  });
  const emailByUserId = new Map(users.map((user) => [user.id, user.email]));

  const items = purchases.flatMap((purchase) => {
    const email = emailByUserId.get(purchase.userId);
    return email
      ? [
          {
            id: purchase.id,
            email,
            offerLabel: purchase.offerLabel,
            paymentType: purchase.paymentType,
            amountCents: purchase.amountCents,
            paidAt: purchase.paidAt.toISOString(),
            accessEndsAt: purchase.accessEndsAt.toISOString(),
            checkoutSessionId: purchase.checkoutSessionId,
          },
        ]
      : [];
  });

  return NextResponse.json(proHolidayPurchaseReportSchema.parse({ items }));
}
