// @polsia:user-owned — signed-in "Refer & Earn" dashboard data (free and Pro accounts).
import 'server-only';

import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getOrCreateReferralCode, getReferralStats } from '@/lib/business/referrals';
import {
  CONNECT_NOT_ENABLED_PREFIX,
  getPayoutAccount,
  refreshPayoutAccountStatus,
} from '@/lib/business/referrals-payouts';
import { getReferredPeople, maskReferredName } from '@/lib/business/referrals-people';
import { referralLink } from '@/lib/business/referrals-rules';
import { referralDashboardResponseSchema } from '@/lib/contracts/referrals';
import { prisma } from '@/lib/db';
import { normalizeUiLanguage, UI_LANGUAGE_COOKIE } from '@/lib/i18n/ui-language';
import { requireAuth, type SessionUser } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }

  try {
    let uiLanguage: 'en' | 'es' = 'en';
    try {
      uiLanguage = normalizeUiLanguage((await cookies()).get(UI_LANGUAGE_COOKIE)?.value) ?? 'en';
    } catch {
      // English by default.
    }
    const code = await getOrCreateReferralCode(user.id, { name: user.name, language: uiLanguage });

    const refresh = new URL(request.url).searchParams.has('refresh');
    let account = await getPayoutAccount(user.id);
    if (account?.stripeAccountId && (refresh || !account.payoutsEnabled)) {
      account = await refreshPayoutAccountStatus(user.id);
    }

    const [stats, people, lastPayout] = await Promise.all([
      getReferralStats(user.id, code.id),
      getReferredPeople([user.id]),
      prisma.referralPayout.findFirst({
        where: { userId: user.id, status: { not: 'skipped' } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const cashPayoutsPending = Boolean(
      account?.lastError?.startsWith(CONNECT_NOT_ENABLED_PREFIX) ||
        (lastPayout?.status === 'failed' &&
          lastPayout.error?.startsWith(CONNECT_NOT_ENABLED_PREFIX)),
    );

    return NextResponse.json(
      referralDashboardResponseSchema.parse({
        code: code.code,
        link: referralLink(code.code),
        language: code.language === 'es' ? 'es' : 'en',
        stats,
        // Members see first name + last initial only; full names and emails stay private.
        people: people.map((person) => ({
          id: person.referralId,
          displayName: maskReferredName(person.name, person.email),
          joinedAt: person.joinedAt.toISOString(),
          status: person.status,
          trialEndsAt: person.trialEndsAt?.toISOString() ?? null,
          lastPaymentAt: person.lastPaymentAt?.toISOString() ?? null,
          earnedCents: person.earnedCents,
        })),
        payout: {
          preferredMethod: account?.preferredMethod === 'credit' ? 'credit' : 'cash',
          hasStripeAccount: Boolean(account?.stripeAccountId),
          detailsSubmitted: account?.detailsSubmitted ?? false,
          payoutsEnabled: account?.payoutsEnabled ?? false,
          cashPayoutsPending,
          lastPayout: lastPayout
            ? {
                periodKey: lastPayout.periodKey,
                method: lastPayout.method === 'credit' ? 'credit' : 'stripe',
                amountCents: lastPayout.amountCents,
                creditCents: lastPayout.creditCents,
                status: lastPayout.status,
                createdAt: lastPayout.createdAt.toISOString(),
              }
            : null,
        },
      }),
    );
  } catch {
    return NextResponse.json(
      { error: 'Unable to load your referral details right now.' },
      { status: 503 },
    );
  }
}
