// @polsia:user-owned — active PaidQuick Pro entitlement gate for member APIs.

import 'server-only';

import { NextResponse } from 'next/server';
import { isHolidayAnnualAccessActive } from '@/lib/business/pro';
import { getProTrial } from '@/lib/business/pro-trial';
import { prisma } from '@/lib/db';
import { requireAuth, type SessionUser } from '@/lib/require-auth';
import { getSubscriptionStatus } from '@/lib/stripe-billing/client';

export async function isQaProBusiness(userId: string): Promise<boolean> {
  const qaAccount = await prisma.qaUserAccount.findUnique({ where: { userId } });
  return qaAccount?.kind === 'pro_business';
}

/** Site owners/admins get full Pro access without a Stripe purchase, so they can run the business. */
export function isOwnerAccount(user: { role?: string | null }): boolean {
  return user.role === 'admin';
}

export async function hasProEntitlement(
  user: Pick<SessionUser, 'id' | 'email'> & { role?: string | null },
): Promise<boolean> {
  if (isOwnerAccount(user)) return true;
  if (await isQaProBusiness(user.id)) return true;

  const trial = await getProTrial(user.id);
  if (trial && trial.endsAt.getTime() > Date.now()) return true;

  const holidayPurchase = await prisma.proHolidayAnnualPurchase.findUnique({
    where: { userId: user.id },
    select: { accessStartsAt: true, accessEndsAt: true },
  });
  if (
    holidayPurchase &&
    isHolidayAnnualAccessActive(
      holidayPurchase.accessStartsAt,
      holidayPurchase.accessEndsAt,
      new Date(),
    )
  ) {
    return true;
  }

  if (trial) {
    try {
      const status = await getSubscriptionStatus({ email: user.email });
      return status.active;
    } catch {
      // An expired local trial is paused when billing status is unavailable.
      return false;
    }
  }

  const status = await getSubscriptionStatus({ email: user.email });
  return status.active;
}

export async function requireProAccess(request: Request): Promise<SessionUser> {
  const user = await requireAuth(request);

  try {
    if (!(await hasProEntitlement(user))) {
      throw NextResponse.json({ error: 'Active Pro access is required.' }, { status: 403 });
    }
  } catch (error) {
    if (error instanceof Response) throw error;
    throw NextResponse.json({ error: 'Unable to verify Pro access right now.' }, { status: 503 });
  }

  return user;
}
