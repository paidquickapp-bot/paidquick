// @polsia:user-owned — referral payouts: Stripe Connect Express cash or PaidQuick Pro credit.
//
// Monthly, on the 1st (UTC): every referrer with an available balance of at least $25 is paid
// once per month (ReferralPayout is unique per user + "YYYY-MM"). Cash goes out as a Stripe
// transfer to their Express account; credit is a negative customer balance transaction (x1.25)
// that Stripe applies to their next subscription invoice.
import 'server-only';

import { CANONICAL_ORIGIN } from '@/lib/business/canonical-url';
import { releaseHeldReferralEarnings } from '@/lib/business/referrals-earnings';
import {
  isReferralPayoutDay,
  REFERRAL_MIN_PAYOUT_CENTS,
  type ReferralPreferredMethod,
  referralCreditCents,
  referralPeriodKey,
} from '@/lib/business/referrals-rules';
import { prisma } from '@/lib/db';
import {
  createAccountOnboardingLink,
  createConnectTransfer,
  createCustomerCredit,
  createExpressConnectedAccount,
  findOrCreateCustomerByEmail,
  isConnectNotEnabledError,
  retrieveConnectedAccount,
  StripeApiError,
} from '@/lib/stripe-billing/client';

/** Prisma P2002 (unique constraint), checked structurally so this module has no runtime Prisma import. */
function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002'
  );
}

export const REFERRAL_DASHBOARD_PATH = '/dashboard/refer';
export const CONNECT_NOT_ENABLED_PREFIX = 'connect_not_enabled';

export class ReferralConnectUnavailableError extends Error {
  constructor(message = 'Cash payouts are being set up — your balance is safe.') {
    super(message);
    this.name = 'ReferralConnectUnavailableError';
  }
}

function errorText(error: unknown): string {
  const base = error instanceof Error ? error.message : String(error);
  return (isConnectNotEnabledError(error) ? `${CONNECT_NOT_ENABLED_PREFIX}: ${base}` : base).slice(
    0,
    500,
  );
}

export async function getPayoutAccount(userId: string) {
  return prisma.referralPayoutAccount.findUnique({ where: { userId } });
}

export async function setPreferredPayoutMethod(userId: string, method: ReferralPreferredMethod) {
  return prisma.referralPayoutAccount.upsert({
    where: { userId },
    create: { userId, preferredMethod: method },
    update: { preferredMethod: method },
  });
}

/** Creates (once) the referrer's Express account and returns a fresh onboarding link. */
export async function startPayoutOnboarding(user: { id: string; email: string }): Promise<string> {
  let account = await getPayoutAccount(user.id);
  try {
    if (!account?.stripeAccountId) {
      const created = await createExpressConnectedAccount({ email: user.email, userId: user.id });
      account = await prisma.referralPayoutAccount.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          stripeAccountId: created.id,
          detailsSubmitted: created.details_submitted === true,
          payoutsEnabled: created.payouts_enabled === true,
          preferredMethod: 'cash',
          lastCheckedAt: new Date(),
        },
        update: {
          stripeAccountId: created.id,
          detailsSubmitted: created.details_submitted === true,
          payoutsEnabled: created.payouts_enabled === true,
          lastError: null,
          lastCheckedAt: new Date(),
        },
      });
    }
    const stripeAccountId = account.stripeAccountId;
    if (!stripeAccountId) throw new Error('Payout account was not created.');
    const link = await createAccountOnboardingLink({
      accountId: stripeAccountId,
      refreshUrl: `${CANONICAL_ORIGIN}${REFERRAL_DASHBOARD_PATH}?payouts=refresh`,
      returnUrl: `${CANONICAL_ORIGIN}${REFERRAL_DASHBOARD_PATH}?payouts=return`,
    });
    return link.url;
  } catch (error) {
    if (isConnectNotEnabledError(error)) {
      await prisma.referralPayoutAccount.upsert({
        where: { userId: user.id },
        create: { userId: user.id, lastError: errorText(error) },
        update: { lastError: errorText(error) },
      });
      throw new ReferralConnectUnavailableError();
    }
    throw error;
  }
}

/** Refreshes details_submitted / payouts_enabled from Stripe. Never throws. */
export async function refreshPayoutAccountStatus(userId: string) {
  const account = await getPayoutAccount(userId);
  if (!account?.stripeAccountId) return account;
  try {
    const remote = await retrieveConnectedAccount(account.stripeAccountId);
    return await prisma.referralPayoutAccount.update({
      where: { userId },
      data: {
        detailsSubmitted: remote.details_submitted === true,
        payoutsEnabled: remote.payouts_enabled === true,
        lastCheckedAt: new Date(),
        lastError: null,
      },
    });
  } catch (error) {
    return prisma.referralPayoutAccount
      .update({ where: { userId }, data: { lastError: errorText(error) } })
      .catch(() => account);
  }
}

export type ReferralPayoutOutcome =
  | { userId: string; status: 'paid'; method: 'stripe' | 'credit'; amountCents: number }
  | { userId: string; status: 'already_paid' | 'below_minimum' | 'payouts_not_enabled' }
  | { userId: string; status: 'failed'; error: string; connectNotEnabled: boolean };

export interface ReferralPayoutRunResult {
  periodKey: string;
  skipped?: 'not_payout_day';
  outcomes: ReferralPayoutOutcome[];
}

/** Definitive Stripe answers (4xx) mean the request did not move money; retry with a new key. */
function isDefinitiveStripeError(error: unknown): boolean {
  return error instanceof StripeApiError && error.status >= 400 && error.status < 500;
}

async function payOneReferrer(userId: string, periodKey: string): Promise<ReferralPayoutOutcome> {
  let payout = await prisma.referralPayout.findUnique({
    where: { userId_periodKey: { userId, periodKey } },
  });
  if (payout?.status === 'paid') return { userId, status: 'already_paid' };

  // A payout whose last attempt may have reached Stripe is resumed with its original method.
  const resumed =
    payout !== null &&
    (await prisma.referralEarning.count({ where: { payoutId: payout.id, status: 'available' } })) >
      0;
  const account = await getPayoutAccount(userId);
  const method: 'stripe' | 'credit' = resumed
    ? payout?.method === 'credit'
      ? 'credit'
      : 'stripe'
    : account?.preferredMethod === 'credit'
      ? 'credit'
      : 'stripe';

  let destination: string | null = null;
  if (method === 'stripe') {
    const refreshed = await refreshPayoutAccountStatus(userId);
    if (!refreshed?.stripeAccountId || !refreshed.payoutsEnabled) {
      return { userId, status: 'payouts_not_enabled' };
    }
    destination = refreshed.stripeAccountId;
  }

  // Reserve: create (or reuse) this month's payout row, then attach the available entries.
  if (!payout) {
    try {
      payout = await prisma.referralPayout.create({
        data: { userId, periodKey, method, amountCents: 0, status: 'processing' },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        payout = await prisma.referralPayout.findUnique({
          where: { userId_periodKey: { userId, periodKey } },
        });
        if (!payout || payout.status === 'paid') return { userId, status: 'already_paid' };
      } else {
        throw error;
      }
    }
  }
  const payoutId = payout.id;

  // Entries still attached from an attempt that may have reached Stripe are re-sent unchanged
  // (same amount, same idempotency key); otherwise attach everything available now.
  const stillAttached = await prisma.referralEarning.count({
    where: { payoutId, status: 'available' },
  });
  if (stillAttached === 0) {
    await prisma.referralEarning.updateMany({
      where: { referrerUserId: userId, status: 'available', payoutId: null },
      data: { payoutId },
    });
  }
  const attached = await prisma.referralEarning.findMany({
    where: { payoutId, status: 'available' },
    select: { amountCents: true },
  });
  const amountCents = attached.reduce((sum, entry) => sum + entry.amountCents, 0);
  if (amountCents < REFERRAL_MIN_PAYOUT_CENTS) {
    await prisma.referralEarning.updateMany({
      where: { payoutId, status: 'available' },
      data: { payoutId: null },
    });
    await prisma.referralPayout.update({
      where: { id: payoutId },
      data: { status: 'skipped', amountCents, error: 'below_minimum' },
    });
    return { userId, status: 'below_minimum' };
  }

  const creditCents = method === 'credit' ? referralCreditCents(amountCents) : null;
  await prisma.referralPayout.update({
    where: { id: payoutId },
    data: { method, amountCents, creditCents, status: 'processing', error: null },
  });
  const idempotencyKey = `pq-referral-payout-${payoutId}-${payout.attempts}`;

  try {
    let transferId: string | null = null;
    let balanceTxnId: string | null = null;
    if (method === 'stripe' && destination) {
      const transfer = await createConnectTransfer({
        amountCents,
        destination,
        idempotencyKey,
        description: `PaidQuick referral rewards ${periodKey}`,
        metadata: { pq_user_id: userId, pq_payout_id: payoutId, pq_period: periodKey },
      });
      transferId = transfer.id;
    } else {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });
      if (!user) throw new Error('Referrer account no longer exists.');
      const customerId = await findOrCreateCustomerByEmail({ email: user.email, userId });
      const txn = await createCustomerCredit({
        customerId,
        creditCents: creditCents ?? referralCreditCents(amountCents),
        description: `PaidQuick referral credit ${periodKey}`,
        idempotencyKey,
        metadata: { pq_user_id: userId, pq_payout_id: payoutId, pq_period: periodKey },
      });
      balanceTxnId = txn.id;
    }

    const paidAt = new Date();
    await prisma.referralEarning.updateMany({
      where: { payoutId, status: 'available' },
      data: { status: 'paid', paidAt },
    });
    await prisma.referralPayout.update({
      where: { id: payoutId },
      data: {
        status: 'paid',
        stripeTransferId: transferId,
        stripeBalanceTxnId: balanceTxnId,
        error: null,
        completedAt: paidAt,
      },
    });
    return { userId, status: 'paid', method, amountCents };
  } catch (error) {
    const message = errorText(error);
    const definitive = isDefinitiveStripeError(error);
    // A definitive Stripe refusal moved no money: release the entries (the balance stays
    // available) and use a new idempotency key next time. A network/5xx failure might have
    // succeeded, so the entries stay attached and the retry re-sends the same request.
    if (definitive) {
      await prisma.referralEarning.updateMany({
        where: { payoutId, status: 'available' },
        data: { payoutId: null },
      });
    }
    await prisma.referralPayout.update({
      where: { id: payoutId },
      data: {
        status: 'failed',
        error: message,
        ...(definitive ? { attempts: { increment: 1 } } : {}),
      },
    });
    return {
      userId,
      status: 'failed',
      error: message,
      connectNotEnabled: isConnectNotEnabledError(error),
    };
  }
}

/**
 * Pays every eligible referrer for `periodKey`. Without `force` it only acts on the 1st of
 * the month (UTC). Safe to run many times: each user is paid at most once per period.
 */
export async function runReferralPayouts(
  options: { now?: Date; force?: boolean } = {},
): Promise<ReferralPayoutRunResult> {
  const now = options.now ?? new Date();
  const periodKey = referralPeriodKey(now);
  if (!options.force && !isReferralPayoutDay(now)) {
    return { periodKey, skipped: 'not_payout_day', outcomes: [] };
  }

  await prisma.referralPayoutRun.upsert({
    where: { periodKey },
    create: { periodKey },
    update: {},
  });

  await releaseHeldReferralEarnings(now);
  const balances = await prisma.referralEarning.groupBy({
    by: ['referrerUserId'],
    where: { status: 'available', payoutId: null },
    _sum: { amountCents: true },
  });

  // Unfinished payouts from an earlier run this month are retried even if their entries are
  // still attached to them (and so not counted in the free balance above).
  const unfinished = await prisma.referralPayout.findMany({
    where: { periodKey, status: { in: ['processing', 'failed'] } },
    select: { userId: true },
  });
  const userIds = new Set<string>(unfinished.map((payout: { userId: string }) => payout.userId));

  const outcomes: ReferralPayoutOutcome[] = [];
  for (const balance of balances) {
    if (userIds.has(balance.referrerUserId)) continue;
    if ((balance._sum.amountCents ?? 0) < REFERRAL_MIN_PAYOUT_CENTS) {
      outcomes.push({ userId: balance.referrerUserId, status: 'below_minimum' });
      continue;
    }
    userIds.add(balance.referrerUserId);
  }

  for (const userId of userIds) {
    try {
      outcomes.push(await payOneReferrer(userId, periodKey));
    } catch (error) {
      outcomes.push({
        userId,
        status: 'failed',
        error: errorText(error),
        connectNotEnabled: isConnectNotEnabledError(error),
      });
    }
  }

  const failed = outcomes.filter((outcome) => outcome.status === 'failed');
  await prisma.referralPayoutRun.update({
    where: { periodKey },
    data: {
      finishedAt: new Date(),
      paidCount: { increment: outcomes.filter((outcome) => outcome.status === 'paid').length },
      errorCount: { increment: failed.length },
      lastError: failed[0] && 'error' in failed[0] ? failed[0].error : null,
    },
  });

  return { periodKey, outcomes };
}
