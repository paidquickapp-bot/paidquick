// @polsia:user-owned — returns only the signed-in member's first confirmed Pro payment id.
import 'server-only';

import { NextResponse } from 'next/server';
import { proSubscribeEventResponseSchema } from '@/lib/contracts/pro-subscribe-event';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let user: Awaited<ReturnType<typeof requireAuth>>;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }

  const qaAccount = await prisma.qaUserAccount.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (qaAccount) {
    return NextResponse.json(proSubscribeEventResponseSchema.parse({ eventId: null }));
  }

  const claimed = await prisma.proFirstPayment.updateMany({
    where: { userId: user.id, trackable: true, dispatchedAt: null },
    data: { dispatchedAt: new Date() },
  });
  const firstPayment =
    claimed.count === 1
      ? await prisma.proFirstPayment.findUnique({
          where: { userId: user.id },
          select: { paymentEventId: true },
        })
      : null;
  return NextResponse.json(
    proSubscribeEventResponseSchema.parse({ eventId: firstPayment?.paymentEventId ?? null }),
  );
}
