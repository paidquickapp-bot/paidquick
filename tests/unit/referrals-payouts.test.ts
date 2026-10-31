// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeDb, type FakeDb } from './referrals-fake-db';

const state = vi.hoisted(() => ({ db: null as unknown as FakeDb }));

const stripe = vi.hoisted(() => {
  class StripeApiError extends Error {
    status: number;
    stripeMessage: string;
    constructor(status: number, message: string) {
      super(`Stripe API request failed: ${status} ${message}`);
      this.status = status;
      this.stripeMessage = message;
    }
  }
  return {
    StripeApiError,
    createConnectTransfer: vi.fn(),
    createCustomerCredit: vi.fn(),
    findOrCreateCustomerByEmail: vi.fn(),
    retrieveConnectedAccount: vi.fn(),
    createExpressConnectedAccount: vi.fn(),
    createAccountOnboardingLink: vi.fn(),
  };
});

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  get prisma() {
    return state.db;
  },
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  ...stripe,
  listStripeEvents: vi.fn(async () => []),
  isConnectNotEnabledError: (error: unknown) =>
    error instanceof Error && /signed up for connect/i.test(error.message),
}));

import {
  ReferralConnectUnavailableError,
  runReferralPayouts,
  startPayoutOnboarding,
} from '@/lib/business/referrals-payouts';

const FIRST = new Date('2026-12-01T09:00:00.000Z');
const LONG_AGO = new Date('2026-10-01T00:00:00.000Z');

async function seedEarnings(db: FakeDb, userId: string, count: number, amountCents = 200) {
  for (let index = 0; index < count; index += 1) {
    await db.referralEarning.create({
      data: {
        referralId: `ref-${userId}`,
        referrerUserId: userId,
        referredUserId: `friend-${index}`,
        stripeEventId: `evt_${userId}_${index}`,
        stripeObjectId: `in_${userId}_${index}`,
        kind: 'monthly',
        amountCents,
        status: 'pending',
        occurredAt: LONG_AGO,
        availableAt: new Date(LONG_AGO.getTime() + 30 * 86_400_000),
      },
    });
  }
}

async function seedReadyAccount(db: FakeDb, userId: string, method: 'cash' | 'credit' = 'cash') {
  await db.user.create({ data: { id: userId, email: `${userId}@example.com`, name: userId } });
  await db.referralPayoutAccount.create({
    data: {
      userId,
      stripeAccountId: `acct_${userId}`,
      payoutsEnabled: true,
      detailsSubmitted: true,
      preferredMethod: method,
    },
  });
}

beforeEach(() => {
  state.db = createFakeDb();
  for (const fn of Object.values(stripe))
    if (typeof fn === 'function' && 'mockReset' in fn) fn.mockReset();
  stripe.retrieveConnectedAccount.mockImplementation(async (id: string) => ({
    id,
    details_submitted: true,
    payouts_enabled: true,
  }));
  stripe.createConnectTransfer.mockResolvedValue({ id: 'tr_1' });
  stripe.findOrCreateCustomerByEmail.mockResolvedValue('cus_1');
  stripe.createCustomerCredit.mockResolvedValue({ id: 'cbtxn_1' });
});

describe('monthly referral payouts', () => {
  it('does nothing outside the 1st of the month unless forced', async () => {
    await seedReadyAccount(state.db, 'sam');
    await seedEarnings(state.db, 'sam', 13);
    const result = await runReferralPayouts({ now: new Date('2026-12-02T09:00:00.000Z') });
    expect(result.skipped).toBe('not_payout_day');
    expect(stripe.createConnectTransfer).not.toHaveBeenCalled();
  });

  it('pays balances of $25 or more by Stripe transfer, once per month', async () => {
    await seedReadyAccount(state.db, 'sam');
    await seedEarnings(state.db, 'sam', 13); // $26
    const first = await runReferralPayouts({ now: FIRST });
    expect(first.outcomes).toEqual([
      { userId: 'sam', status: 'paid', method: 'stripe', amountCents: 2600 },
    ]);
    const call = stripe.createConnectTransfer.mock.calls[0]?.[0];
    expect(call).toMatchObject({ amountCents: 2600, destination: 'acct_sam' });
    const payout = state.db.referralPayout.rows[0];
    expect(call.idempotencyKey).toContain(payout?.id);
    expect(state.db.referralEarning.rows.every((row) => row.status === 'paid')).toBe(true);

    // A second run the same month never pays the same person again.
    const second = await runReferralPayouts({ now: new Date('2026-12-01T10:00:00.000Z') });
    expect(second.outcomes).toEqual([]);
    expect(stripe.createConnectTransfer).toHaveBeenCalledTimes(1);
    expect(state.db.referralPayout.rows).toHaveLength(1);
  });

  it('keeps balances under $25 for a later month', async () => {
    await seedReadyAccount(state.db, 'sam');
    await seedEarnings(state.db, 'sam', 12); // $24
    const result = await runReferralPayouts({ now: FIRST });
    expect(result.outcomes).toEqual([{ userId: 'sam', status: 'below_minimum' }]);
    expect(stripe.createConnectTransfer).not.toHaveBeenCalled();
    expect(state.db.referralEarning.rows.every((row) => row.status === 'available')).toBe(true);
  });

  it('pays Pro credit at x1.25 as a customer balance credit', async () => {
    await seedReadyAccount(state.db, 'ana', 'credit');
    await seedEarnings(state.db, 'ana', 13);
    const result = await runReferralPayouts({ now: FIRST });
    expect(result.outcomes[0]).toMatchObject({
      status: 'paid',
      method: 'credit',
      amountCents: 2600,
    });
    expect(stripe.createCustomerCredit).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: 'cus_1', creditCents: 3250 }),
    );
    expect(stripe.createConnectTransfer).not.toHaveBeenCalled();
    expect(state.db.referralPayout.rows[0]).toMatchObject({
      method: 'credit',
      creditCents: 3250,
      status: 'paid',
      stripeBalanceTxnId: 'cbtxn_1',
    });
  });

  it('keeps the balance available when Stripe Connect is not enabled', async () => {
    await seedReadyAccount(state.db, 'sam');
    await seedEarnings(state.db, 'sam', 13);
    stripe.createConnectTransfer.mockRejectedValueOnce(
      new stripe.StripeApiError(
        400,
        "You can only create transfers if you've signed up for Connect",
      ),
    );
    const result = await runReferralPayouts({ now: FIRST });
    expect(result.outcomes[0]).toMatchObject({ status: 'failed', connectNotEnabled: true });
    expect(state.db.referralPayout.rows[0]).toMatchObject({ status: 'failed', attempts: 1 });
    expect(String(state.db.referralPayout.rows[0]?.error)).toMatch(/^connect_not_enabled/);
    expect(
      state.db.referralEarning.rows.every(
        (row) => row.status === 'available' && row.payoutId === null,
      ),
    ).toBe(true);

    // Retried later the same day with a fresh idempotency key, and paid once.
    const retry = await runReferralPayouts({ now: new Date('2026-12-01T11:00:00.000Z') });
    expect(retry.outcomes[0]).toMatchObject({ status: 'paid', amountCents: 2600 });
    const keys = stripe.createConnectTransfer.mock.calls.map((call) => call[0].idempotencyKey);
    expect(new Set(keys).size).toBe(2);
  });

  it('re-sends the same request after a network failure (no double pay)', async () => {
    await seedReadyAccount(state.db, 'sam');
    await seedEarnings(state.db, 'sam', 13);
    stripe.createConnectTransfer.mockRejectedValueOnce(new TypeError('fetch failed'));
    await runReferralPayouts({ now: FIRST });
    await runReferralPayouts({ now: new Date('2026-12-01T11:00:00.000Z') });
    const calls = stripe.createConnectTransfer.mock.calls.map((call) => call[0]);
    expect(calls).toHaveLength(2);
    expect(calls[0].idempotencyKey).toBe(calls[1].idempotencyKey);
    expect(calls[1].amountCents).toBe(calls[0].amountCents);
  });

  it('waits for cash referrers who have not finished Stripe setup', async () => {
    await state.db.user.create({ data: { id: 'new', email: 'new@example.com', name: 'New' } });
    await seedEarnings(state.db, 'new', 20);
    const result = await runReferralPayouts({ now: FIRST });
    expect(result.outcomes).toEqual([{ userId: 'new', status: 'payouts_not_enabled' }]);
    expect(state.db.referralEarning.rows.every((row) => row.status === 'available')).toBe(true);
  });
});

describe('payout onboarding', () => {
  it('reports Connect-not-enabled without losing anything', async () => {
    stripe.createExpressConnectedAccount.mockRejectedValueOnce(
      new stripe.StripeApiError(
        400,
        "You can only create new accounts if you've signed up for Connect",
      ),
    );
    await expect(
      startPayoutOnboarding({ id: 'sam', email: 'sam@example.com' }),
    ).rejects.toBeInstanceOf(ReferralConnectUnavailableError);
    expect(String(state.db.referralPayoutAccount.rows[0]?.lastError)).toMatch(
      /^connect_not_enabled/,
    );
  });

  it('creates an Express account once and returns an onboarding link', async () => {
    stripe.createExpressConnectedAccount.mockResolvedValue({
      id: 'acct_1',
      details_submitted: false,
      payouts_enabled: false,
    });
    stripe.createAccountOnboardingLink.mockResolvedValue({ url: 'https://connect.stripe.com/x' });
    expect(await startPayoutOnboarding({ id: 'sam', email: 'sam@example.com' })).toBe(
      'https://connect.stripe.com/x',
    );
    await startPayoutOnboarding({ id: 'sam', email: 'sam@example.com' });
    expect(stripe.createExpressConnectedAccount).toHaveBeenCalledTimes(1);
    expect(stripe.createAccountOnboardingLink.mock.calls[0]?.[0]).toMatchObject({
      accountId: 'acct_1',
    });
    expect(stripe.createAccountOnboardingLink.mock.calls[0]?.[0].returnUrl).toContain(
      '/dashboard/refer',
    );
  });
});
