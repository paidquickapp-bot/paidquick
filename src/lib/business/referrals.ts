// @polsia:user-owned — server side of "Refer & Earn": codes, clicks, signup attribution, stats.
import 'server-only';

import { cookies } from 'next/headers';
import { PRO_TRIAL_PERIOD_DAYS } from '@/lib/business/pro';
import {
  generateReferralCode,
  isSelfReferral,
  normalizeReferralCode,
  REFERRAL_COOKIE,
  REFERRED_TRIAL_DAYS,
  type ReferralLanguage,
  readReferralCookie,
  startOfUtcMonth,
} from '@/lib/business/referrals-rules';
import { prisma } from '@/lib/db';

const MAX_CODE_ATTEMPTS = 8;

/** Prisma P2002 (unique constraint), checked structurally so this module has no runtime Prisma import. */
function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002'
  );
}

/** Returns the user's referral code, creating a unique one on first use. */
export async function getOrCreateReferralCode(
  userId: string,
  options: { name?: string | null; language?: ReferralLanguage } = {},
) {
  const existing = await prisma.referralCode.findUnique({ where: { userId } });
  if (existing) return existing;

  let name = options.name;
  if (name === undefined) {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    name = user?.name ?? null;
  }

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const code = generateReferralCode(attempt < MAX_CODE_ATTEMPTS / 2 ? name : null);
    try {
      return await prisma.referralCode.create({
        data: { userId, code, language: options.language ?? 'en' },
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      // Either the code collided (retry with new random characters) or a parallel request
      // already created this user's row (return it).
      const raced = await prisma.referralCode.findUnique({ where: { userId } });
      if (raced) return raced;
    }
  }
  throw new Error('Could not create a unique referral code.');
}

export async function findReferralCode(code: string | null | undefined) {
  const normalized = normalizeReferralCode(code);
  if (!normalized) return null;
  return prisma.referralCode.findUnique({ where: { code: normalized } });
}

/** True when this request carries a pq_ref cookie for a real code (signup page "invited" note). */
export async function hasValidReferralCookie(): Promise<boolean> {
  try {
    const value = (await cookies()).get(REFERRAL_COOKIE)?.value;
    return Boolean(value && (await findReferralCode(value)));
  } catch {
    return false;
  }
}

export async function recordReferralClick(input: {
  codeId: string;
  landingPath?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
}): Promise<void> {
  const clean = (value: string | null | undefined) => value?.trim().slice(0, 128) || null;
  await prisma.referralClick.create({
    data: {
      codeId: input.codeId,
      landingPath: clean(input.landingPath),
      utmSource: clean(input.utmSource),
      utmMedium: clean(input.utmMedium),
      utmCampaign: clean(input.utmCampaign),
    },
  });
}

export type ReferralAttributionResult =
  | { status: 'created'; referralId: string; referrerUserId: string }
  | { status: 'no_cookie' | 'unknown_code' | 'self_referral' | 'already_referred' };

/**
 * Runs in the better-auth "user created" hook. Stores referrer -> referred once; the
 * unique referredUserId makes it permanent and unchangeable.
 */
export async function attributeReferralAtSignup(
  user: { id: string; email: string },
  headers: Headers | undefined,
): Promise<ReferralAttributionResult> {
  const code = readReferralCookie(headers?.get('cookie'));
  if (!code) return { status: 'no_cookie' };
  const referralCode = await prisma.referralCode.findUnique({ where: { code } });
  if (!referralCode) return { status: 'unknown_code' };

  const referrer = await prisma.user.findUnique({
    where: { id: referralCode.userId },
    select: { id: true, email: true },
  });
  if (!referrer) return { status: 'unknown_code' };
  if (
    isSelfReferral({
      referrerUserId: referrer.id,
      referrerEmail: referrer.email,
      referredUserId: user.id,
      referredEmail: user.email,
    })
  ) {
    return { status: 'self_referral' };
  }

  try {
    const referral = await prisma.referral.create({
      data: {
        referrerUserId: referrer.id,
        referredUserId: user.id,
        codeId: referralCode.id,
        source: 'cookie',
      },
    });
    return { status: 'created', referralId: referral.id, referrerUserId: referrer.id };
  } catch (error) {
    if (isUniqueViolation(error)) return { status: 'already_referred' };
    throw error;
  }
}

/** Trial length for this account: referred friends get 14 days, everyone else the standard 7. */
export async function getProTrialDaysForUser(userId: string): Promise<number> {
  try {
    const referral = await prisma.referral.findUnique({
      where: { referredUserId: userId },
      select: { id: true },
    });
    return referral ? REFERRED_TRIAL_DAYS : PRO_TRIAL_PERIOD_DAYS;
  } catch {
    // Referral lookup problems never block a trial; the standard length applies.
    return PRO_TRIAL_PERIOD_DAYS;
  }
}

/** Signed-in Free footer link: the user's referral code, created on demand. */
export async function getReferralFooterCode(user: {
  id: string;
  name?: string | null;
}): Promise<string | null> {
  try {
    const code = await getOrCreateReferralCode(user.id, { name: user.name ?? null });
    return code.code;
  } catch {
    return null;
  }
}

const PAYING_MONTHLY_WINDOW_DAYS = 35;
const PAYING_YEARLY_WINDOW_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface ReferralStats {
  clicks: number;
  signups: number;
  onTrial: number;
  paying: number;
  earnedThisMonthCents: number;
  pendingCents: number;
  availableCents: number;
  paidOutCents: number;
}

/** Stats for one referrer. Amounts are cents. */
export async function getReferralStats(
  referrerUserId: string,
  codeId: string | null,
  now: Date = new Date(),
): Promise<ReferralStats> {
  const referrals = await prisma.referral.findMany({
    where: { referrerUserId },
    select: { id: true, referredUserId: true },
  });
  const referredIds = referrals.map((referral) => referral.referredUserId);

  const monthlyCutoff = new Date(now.getTime() - PAYING_MONTHLY_WINDOW_DAYS * DAY_MS);
  const yearlyCutoff = new Date(now.getTime() - PAYING_YEARLY_WINDOW_DAYS * DAY_MS);

  const [clicks, trials, recentEarnings, earnings, payouts] = await Promise.all([
    codeId ? prisma.referralClick.count({ where: { codeId } }) : Promise.resolve(0),
    referredIds.length > 0
      ? prisma.proTrial.findMany({
          where: { userId: { in: referredIds }, endsAt: { gt: now }, convertedAt: null },
          select: { userId: true },
        })
      : Promise.resolve([]),
    prisma.referralEarning.findMany({
      where: {
        referrerUserId,
        status: { not: 'voided' },
        OR: [
          { kind: 'monthly', occurredAt: { gte: monthlyCutoff } },
          { kind: 'yearly', occurredAt: { gte: yearlyCutoff } },
        ],
      },
      select: { referredUserId: true },
    }),
    prisma.referralEarning.findMany({
      where: { referrerUserId },
      select: { amountCents: true, status: true, kind: true, occurredAt: true },
    }),
    prisma.referralPayout.findMany({
      where: { userId: referrerUserId, status: 'paid' },
      select: { amountCents: true },
    }),
  ]);

  const payingIds = new Set(recentEarnings.map((earning) => earning.referredUserId));
  const onTrial = trials.filter((trial) => !payingIds.has(trial.userId)).length;
  const monthStart = startOfUtcMonth(now);
  let earnedThisMonthCents = 0;
  let pendingCents = 0;
  let availableCents = 0;
  for (const earning of earnings) {
    if (earning.status === 'voided') continue;
    if (earning.kind !== 'clawback' && earning.occurredAt >= monthStart) {
      earnedThisMonthCents += earning.amountCents;
    }
    if (earning.status === 'pending') pendingCents += earning.amountCents;
    if (earning.status === 'available') availableCents += earning.amountCents;
  }

  return {
    clicks,
    signups: referrals.length,
    onTrial,
    paying: payingIds.size,
    earnedThisMonthCents,
    pendingCents,
    availableCents,
    paidOutCents: payouts.reduce((sum, payout) => sum + payout.amountCents, 0),
  };
}
