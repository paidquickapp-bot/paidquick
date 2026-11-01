// @polsia:user-owned — admin-only Refer & Earn report: referrers, recent earnings and payouts.
import 'server-only';

import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getReferredPeople } from '@/lib/business/referrals-people';
import { adminReferralReportSchema } from '@/lib/contracts/referrals';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

const DAY_MS = 24 * 60 * 60 * 1000;

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const now = Date.now();
  const [referrals, earnings, payouts, recentEarnings, accounts, people] = await Promise.all([
    prisma.referral.findMany({ select: { referrerUserId: true, referredUserId: true } }),
    prisma.referralEarning.findMany({
      select: {
        referrerUserId: true,
        referredUserId: true,
        kind: true,
        amountCents: true,
        status: true,
        occurredAt: true,
      },
    }),
    prisma.referralPayout.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
    prisma.referralEarning.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
    prisma.referralPayoutAccount.findMany(),
    getReferredPeople(),
  ]);

  const referrerIds = [...new Set(referrals.map((referral) => referral.referrerUserId))];
  const userIds = new Set<string>(referrerIds);
  for (const earning of recentEarnings) {
    userIds.add(earning.referrerUserId);
    userIds.add(earning.referredUserId);
  }
  for (const payout of payouts) userIds.add(payout.userId);

  const [users, codes] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: [...userIds] } },
      select: { id: true, email: true },
    }),
    prisma.referralCode.findMany({
      where: { userId: { in: referrerIds } },
      select: { userId: true, code: true },
    }),
  ]);
  const emailById = new Map(users.map((user) => [user.id, user.email]));
  const codeById = new Map(codes.map((code) => [code.userId, code.code]));
  const accountById = new Map(accounts.map((account) => [account.userId, account]));

  const rows = referrerIds.map((userId) => {
    const own = earnings.filter((earning) => earning.referrerUserId === userId);
    const paying = new Set(
      own
        .filter(
          (earning) =>
            earning.status !== 'voided' &&
            ((earning.kind === 'monthly' && now - earning.occurredAt.getTime() <= 35 * DAY_MS) ||
              (earning.kind === 'yearly' && now - earning.occurredAt.getTime() <= 366 * DAY_MS)),
        )
        .map((earning) => earning.referredUserId),
    );
    const sum = (status: string) =>
      own.filter((earning) => earning.status === status).reduce((t, e) => t + e.amountCents, 0);
    const account = accountById.get(userId);
    const method = account?.preferredMethod === 'credit' ? 'credit' : 'cash';
    const payoutStatus =
      method === 'credit'
        ? 'Pro credit'
        : account?.payoutsEnabled
          ? 'Stripe ready'
          : account?.stripeAccountId
            ? 'Stripe onboarding'
            : account?.lastError
              ? 'Connect unavailable'
              : 'Not set up';
    return {
      userId,
      email: emailById.get(userId) ?? '(deleted account)',
      code: codeById.get(userId) ?? null,
      referrals: referrals.filter((referral) => referral.referrerUserId === userId).length,
      paying: paying.size,
      earnedCents: own
        .filter((earning) => earning.status !== 'voided')
        .reduce((t, e) => t + e.amountCents, 0),
      pendingCents: sum('pending'),
      availableCents: sum('available'),
      paidCents: sum('paid'),
      payoutMethod: method,
      payoutStatus,
      people: people
        .filter((person) => person.referrerUserId === userId)
        .map((person) => ({
          id: person.referralId,
          name: person.name,
          email: person.email || '(deleted account)',
          joinedAt: person.joinedAt.toISOString(),
          status: person.status,
          trialEndsAt: person.trialEndsAt?.toISOString() ?? null,
          lastPaymentAt: person.lastPaymentAt?.toISOString() ?? null,
          earnedCents: person.earnedCents,
        })),
    };
  });
  rows.sort((a, b) => b.earnedCents - a.earnedCents || b.referrals - a.referrals);

  return NextResponse.json(
    adminReferralReportSchema.parse({
      referrers: rows,
      earnings: recentEarnings.map((earning) => ({
        id: earning.id,
        referrerEmail: emailById.get(earning.referrerUserId) ?? '(deleted account)',
        referredEmail: emailById.get(earning.referredUserId) ?? '(deleted account)',
        kind: earning.kind,
        amountCents: earning.amountCents,
        status: earning.status,
        occurredAt: earning.occurredAt.toISOString(),
        availableAt: earning.availableAt.toISOString(),
        voidReason: earning.voidReason,
      })),
      payouts: payouts.map((payout) => ({
        id: payout.id,
        email: emailById.get(payout.userId) ?? '(deleted account)',
        periodKey: payout.periodKey,
        method: payout.method,
        amountCents: payout.amountCents,
        creditCents: payout.creditCents,
        status: payout.status,
        error: payout.error,
        createdAt: payout.createdAt.toISOString(),
      })),
    }),
  );
}
