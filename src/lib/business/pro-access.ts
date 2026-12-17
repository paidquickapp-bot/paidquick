// @polsia:user-owned — active PaidQuick Pro entitlement gate for member APIs.

import 'server-only';

import { NextResponse } from 'next/server';
import { getBillingStatus } from '@/lib/business/billing-status';
import { isHolidayAnnualAccessActive } from '@/lib/business/pro';
import { getProTrial } from '@/lib/business/pro-trial';
import { prisma } from '@/lib/db';
import { requireAuth, type SessionUser } from '@/lib/require-auth';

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
      const status = await getBillingStatus({ email: user.email });
      return status.active;
    } catch {
      // An expired local trial is paused when billing status is unavailable.
      return false;
    }
  }

  const status = await getBillingStatus({ email: user.email });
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

/**
 * Free account (option 1, William Dec 16, 2026): any signed-in account may save invoices, see who
 * still owes it, mark invoices paid and share a plain link. `pro` says whether Pro-only parts
 * (Pay buttons, QR, PaidQuick emails, deposits, partial payments, photos, reminders) are allowed.
 * A billing check that fails answers 503, the same as requireProAccess, so a paying member is
 * never silently downgraded to the free behavior.
 */
export async function requireAccountAccess(
  request: Request,
): Promise<{ user: SessionUser; pro: boolean }> {
  const user = await requireAuth(request);
  try {
    return { user, pro: await hasProEntitlement(user) };
  } catch {
    throw NextResponse.json({ error: 'Unable to verify Pro access right now.' }, { status: 503 });
  }
}

/**
 * Whether a hosted invoice's owner has Pro right now (public invoice pages and client actions).
 * When the check itself fails, Pro features stay on so a paying member's clients are never blocked.
 */
export async function ownerHasProAccess(userId: string): Promise<boolean> {
  const owner = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true },
  });
  if (!owner) return false;
  try {
    return await hasProEntitlement(owner);
  } catch {
    return true;
  }
}
