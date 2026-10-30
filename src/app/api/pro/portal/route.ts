// @polsia:user-owned — authenticated PaidQuick Pro billing portal.

import 'server-only';

import { NextResponse } from 'next/server';
import { PRO_CANONICAL_ORIGIN, PRO_PORTAL_RETURN_PATH } from '@/lib/business/pro';
import { proPortalResponseSchema } from '@/lib/contracts/pro';
import { prisma } from '@/lib/db';
import { requireAuth, type SessionUser } from '@/lib/require-auth';
import { createCustomerPortalSession } from '@/lib/stripe-billing/client';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }

  const qaAccount = await prisma.qaUserAccount.findUnique({ where: { userId: user.id } });
  if (qaAccount?.kind === 'pro_business') {
    return NextResponse.json(
      { error: 'QA Pro access does not use the Stripe billing portal.' },
      {
        status: 409,
      },
    );
  }

  try {
    const portal = await createCustomerPortalSession({
      customerEmail: user.email,
      returnUrl: `${PRO_CANONICAL_ORIGIN}${PRO_PORTAL_RETURN_PATH}`,
    });

    return NextResponse.json(proPortalResponseSchema.parse({ url: portal.url }));
  } catch {
    return NextResponse.json(
      { error: 'Billing portal is temporarily unavailable.' },
      { status: 503 },
    );
  }
}
