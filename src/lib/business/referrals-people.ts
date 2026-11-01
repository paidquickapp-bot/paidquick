// @polsia:user-owned — "People you referred": one row per referred account with its plan status
// and what it has earned the referrer. Shared by the member dashboard (privacy-masked) and the
// admin report (full name and email).
import 'server-only';

import { prisma } from '@/lib/db';

const DAY_MS = 24 * 60 * 60 * 1000;
const PAYING_MONTHLY_WINDOW_DAYS = 35;
const PAYING_YEARLY_WINDOW_DAYS = 366;

/**
 * free: signed up, never started Pro (or the trial ran out without paying).
 * trial: on the free Pro trial right now.
 * paying_monthly / paying_yearly: Pro is paid up; the referrer is earning.
 * stopped: paid for Pro before, but the plan has ended.
 */
export type ReferredPersonStatus =
  | 'free'
  | 'trial'
  | 'paying_monthly'
  | 'paying_yearly'
  | 'stopped';

export interface ReferredPerson {
  referralId: string;
  referrerUserId: string;
  referredUserId: string;
  name: string;
  email: string;
  joinedAt: Date;
  status: ReferredPersonStatus;
  trialEndsAt: Date | null;
  lastPaymentAt: Date | null;
  /** Non-voided earnings from this person, after any clawbacks. */
  earnedCents: number;
}

/** Every referred account for the given referrers (all referrers when omitted), newest first. */
export async function getReferredPeople(
  referrerUserIds?: string[],
  now: Date = new Date(),
): Promise<ReferredPerson[]> {
  const referrals = await prisma.referral.findMany({
    where: referrerUserIds ? { referrerUserId: { in: referrerUserIds } } : undefined,
    orderBy: { createdAt: 'desc' },
    select: { id: true, referrerUserId: true, referredUserId: true, createdAt: true },
  });
  if (referrals.length === 0) return [];
  const referredIds = referrals.map((referral) => referral.referredUserId);

  const [users, trials, earnings] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: referredIds } },
      select: { id: true, name: true, email: true },
    }),
    prisma.proTrial.findMany({
      where: { userId: { in: referredIds } },
      select: { userId: true, endsAt: true, convertedAt: true },
    }),
    prisma.referralEarning.findMany({
      where: { referralId: { in: referrals.map((referral) => referral.id) } },
      select: { referralId: true, kind: true, amountCents: true, status: true, occurredAt: true },
    }),
  ]);
  const userById = new Map(users.map((user) => [user.id, user]));
  const trialById = new Map(trials.map((trial) => [trial.userId, trial]));

  const monthlyCutoff = now.getTime() - PAYING_MONTHLY_WINDOW_DAYS * DAY_MS;
  const yearlyCutoff = now.getTime() - PAYING_YEARLY_WINDOW_DAYS * DAY_MS;

  return referrals.map((referral) => {
    const user = userById.get(referral.referredUserId);
    const own = earnings.filter(
      (earning) => earning.referralId === referral.id && earning.status !== 'voided',
    );
    const payments = own
      .filter((earning) => earning.kind === 'monthly' || earning.kind === 'yearly')
      .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
    const last = payments[0] ?? null;
    const trial = trialById.get(referral.referredUserId);
    const onTrial = Boolean(trial && !trial.convertedAt && trial.endsAt.getTime() > now.getTime());

    let status: ReferredPersonStatus = 'free';
    if (last?.kind === 'monthly' && last.occurredAt.getTime() >= monthlyCutoff) {
      status = 'paying_monthly';
    } else if (last?.kind === 'yearly' && last.occurredAt.getTime() >= yearlyCutoff) {
      status = 'paying_yearly';
    } else if (onTrial) {
      status = 'trial';
    } else if (last) {
      status = 'stopped';
    }

    return {
      referralId: referral.id,
      referrerUserId: referral.referrerUserId,
      referredUserId: referral.referredUserId,
      name: user?.name?.trim() ?? '',
      email: user?.email ?? '',
      joinedAt: referral.createdAt,
      status,
      trialEndsAt: status === 'trial' && trial ? trial.endsAt : null,
      lastPaymentAt: last?.occurredAt ?? null,
      earnedCents: own.reduce((total, earning) => total + earning.amountCents, 0),
    };
  });
}

/**
 * What a referrer is shown instead of the person's full name and email: first name plus last
 * initial ("Maria G."), or a masked email ("m•••@gmail.com") when no name was given.
 */
export function maskReferredName(name: string, email: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (first) {
    const last = parts.length > 1 ? parts[parts.length - 1] : undefined;
    const lastInitial = last ? ` ${last.charAt(0).toUpperCase()}.` : '';
    return `${first.charAt(0).toUpperCase()}${first.slice(1)}${lastInitial}`;
  }
  const [local, domain] = email.split('@');
  if (!local || !domain) return 'PaidQuick member';
  return `${local[0]}•••@${domain}`;
}
