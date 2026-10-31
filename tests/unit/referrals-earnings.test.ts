// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeDb, type FakeDb } from './referrals-fake-db';

const state = vi.hoisted(() => ({
  db: null as unknown as FakeDb,
  events: [] as unknown[],
  cookie: '' as string,
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => undefined }),
}));
vi.mock('@/lib/db', () => ({
  get prisma() {
    return state.db;
  },
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  listStripeEvents: vi.fn(async () => state.events),
}));

import {
  attributeReferralAtSignup,
  getOrCreateReferralCode,
  getProTrialDaysForUser,
  getReferralStats,
} from '@/lib/business/referrals';
import {
  classifyReferralStripeEvent,
  reconcileReferralEarnings,
} from '@/lib/business/referrals-earnings';

const PAID_AT = 1_793_000_000; // 2026-10-26T...Z

function invoicePaid(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    type: 'invoice.paid',
    created: PAID_AT,
    data: {
      object: {
        id: `in_${id}`,
        customer_email: 'Friend@Example.com',
        amount_paid: 500,
        billing_reason: 'subscription_cycle',
        subscription: 'sub_1',
        payment_intent: `pi_${id}`,
        charge: `ch_${id}`,
        subscription_details: { metadata: { pro_plan: 'monthly' } },
        lines: {
          data: [
            {
              description: '1 × PaidQuick Pro — monthly (at $5.00 / month)',
              price: { recurring: { interval: 'month' } },
            },
          ],
        },
        ...overrides,
      },
    },
  };
}

function yearlyCheckout(id: string) {
  return {
    id,
    type: 'checkout.session.completed',
    created: PAID_AT,
    data: {
      object: {
        id: `cs_${id}`,
        mode: 'payment',
        payment_status: 'paid',
        amount_total: 3900,
        customer_details: { email: 'friend@example.com' },
        payment_intent: `pi_${id}`,
        metadata: { pro_plan: 'annual', pq_product_name: 'PaidQuick Pro — 1 year prepaid' },
      },
    },
  };
}

function refund(id: string, paymentIntent: string) {
  return {
    id,
    type: 'charge.refunded',
    created: PAID_AT + 3600,
    data: {
      object: {
        id: `ch_r_${id}`,
        payment_intent: paymentIntent,
        amount_refunded: 500,
        refunded: true,
      },
    },
  };
}

async function seedReferral(db: FakeDb) {
  await db.user.create({ data: { id: 'referrer', email: 'sam@example.com', name: 'Sam' } });
  await db.user.create({ data: { id: 'friend', email: 'friend@example.com', name: 'Friend' } });
  await db.referral.create({
    data: {
      id: 'ref-1',
      referrerUserId: 'referrer',
      referredUserId: 'friend',
      codeId: 'code-1',
      source: 'cookie',
      createdAt: new Date((PAID_AT - 86_400) * 1000),
    },
  });
}

beforeEach(() => {
  state.db = createFakeDb();
  state.events = [];
});

describe('classifying Stripe events', () => {
  it('maps a paid monthly invoice to a monthly payment', () => {
    expect(classifyReferralStripeEvent(invoicePaid('evt_1') as never)).toMatchObject({
      type: 'payment',
      kind: 'monthly',
      email: 'Friend@Example.com',
      objectId: 'in_evt_1',
      paymentIntentId: 'pi_evt_1',
    });
  });

  it('ignores $0 trial invoices and unrelated checkouts', () => {
    expect(
      classifyReferralStripeEvent(invoicePaid('evt_0', { amount_paid: 0 }) as never),
    ).toBeNull();
    const deposit = yearlyCheckout('evt_dep');
    (deposit.data.object as Record<string, unknown>).metadata = { pq_product_name: 'Deposit' };
    expect(classifyReferralStripeEvent(deposit as never)).toBeNull();
  });

  it('does not count subscription checkouts (the invoice counts instead)', () => {
    const sub = yearlyCheckout('evt_sub');
    (sub.data.object as Record<string, unknown>).mode = 'subscription';
    expect(classifyReferralStripeEvent(sub as never)).toBeNull();
  });
});

describe('referral earnings reconciliation', () => {
  it('records $2 for a referred monthly payment, pending for 30 days', async () => {
    await seedReferral(state.db);
    state.events = [invoicePaid('evt_1')];
    const result = await reconcileReferralEarnings(new Date(PAID_AT * 1000 + 60_000));
    expect(result.recorded).toBe(1);
    expect(state.db.referralEarning.rows).toHaveLength(1);
    expect(state.db.referralEarning.rows[0]).toMatchObject({
      kind: 'monthly',
      amountCents: 200,
      status: 'pending',
      referrerUserId: 'referrer',
    });
  });

  it('records $10 for a $39 one-time yearly purchase', async () => {
    await seedReferral(state.db);
    state.events = [yearlyCheckout('evt_y')];
    await reconcileReferralEarnings(new Date(PAID_AT * 1000));
    expect(state.db.referralEarning.rows[0]).toMatchObject({ kind: 'yearly', amountCents: 1000 });
  });

  it('records nothing for a $0 invoice', async () => {
    await seedReferral(state.db);
    state.events = [invoicePaid('evt_0', { amount_paid: 0 })];
    await reconcileReferralEarnings();
    expect(state.db.referralEarning.rows).toHaveLength(0);
  });

  it('is idempotent on duplicate events and on the same invoice', async () => {
    await seedReferral(state.db);
    state.events = [invoicePaid('evt_1'), invoicePaid('evt_1')];
    await reconcileReferralEarnings();
    state.events = [invoicePaid('evt_1'), invoicePaid('evt_other', { id: 'in_evt_1' })];
    await reconcileReferralEarnings();
    expect(state.db.referralEarning.rows).toHaveLength(1);
  });

  it('pays nothing when the referrer or referred account is a QA account', async () => {
    await seedReferral(state.db);
    await state.db.qaUserAccount.create({ data: { userId: 'friend', kind: 'pro_business' } });
    state.events = [invoicePaid('evt_1')];
    await reconcileReferralEarnings();
    expect(state.db.referralEarning.rows).toHaveLength(0);
  });

  it('pays nothing for users who were not referred, and only the direct referrer', async () => {
    await seedReferral(state.db);
    // grandchild: referred by "friend"; a payment by them must only credit "friend".
    await state.db.user.create({ data: { id: 'grand', email: 'grand@example.com', name: 'G' } });
    await state.db.referral.create({
      data: {
        referrerUserId: 'friend',
        referredUserId: 'grand',
        codeId: 'code-2',
        createdAt: new Date((PAID_AT - 60) * 1000),
      },
    });
    state.events = [
      invoicePaid('evt_g', { customer_email: 'grand@example.com', id: 'in_g' }),
      invoicePaid('evt_n', { customer_email: 'nobody@example.com', id: 'in_n' }),
    ];
    await reconcileReferralEarnings();
    expect(state.db.referralEarning.rows).toHaveLength(1);
    expect(state.db.referralEarning.rows[0]).toMatchObject({ referrerUserId: 'friend' });
  });

  it('voids an earning whose payment was refunded', async () => {
    await seedReferral(state.db);
    state.events = [invoicePaid('evt_1'), refund('evt_r', 'pi_evt_1')];
    const result = await reconcileReferralEarnings();
    expect(result.reversed).toBe(1);
    expect(state.db.referralEarning.rows[0]).toMatchObject({
      status: 'voided',
      voidReason: 'refunded',
    });
  });

  it('claws back an earning refunded after it was paid out', async () => {
    await seedReferral(state.db);
    state.events = [invoicePaid('evt_1')];
    await reconcileReferralEarnings();
    await state.db.referralEarning.updateMany({
      data: { status: 'paid', payoutId: 'payout-1' },
    });
    state.events = [refund('evt_r', 'pi_evt_1'), refund('evt_r2', 'pi_evt_1')];
    await reconcileReferralEarnings();
    const clawbacks = state.db.referralEarning.rows.filter((row) => row.kind === 'clawback');
    expect(clawbacks).toHaveLength(1);
    expect(clawbacks[0]).toMatchObject({ amountCents: -200, status: 'available' });
  });

  it('makes held earnings available after 30 days and persists the cursor', async () => {
    await seedReferral(state.db);
    state.events = [invoicePaid('evt_1')];
    await reconcileReferralEarnings(new Date(PAID_AT * 1000 + 29 * 86_400_000));
    expect(state.db.referralEarning.rows[0]?.status).toBe('pending');
    state.events = [];
    const later = await reconcileReferralEarnings(new Date(PAID_AT * 1000 + 30 * 86_400_000));
    expect(later.released).toBe(1);
    expect(state.db.referralEarning.rows[0]?.status).toBe('available');
    expect(state.db.referralCursor.rows[0]).toMatchObject({ lastEventCreated: PAID_AT });
  });

  it('reports stats for the referrer', async () => {
    await seedReferral(state.db);
    state.events = [invoicePaid('evt_1')];
    await reconcileReferralEarnings(new Date(PAID_AT * 1000));
    const stats = await getReferralStats('referrer', null, new Date(PAID_AT * 1000 + 1000));
    expect(stats).toMatchObject({ signups: 1, paying: 1, pendingCents: 200, availableCents: 0 });
  });
});

describe('signup attribution', () => {
  async function seedCode() {
    await state.db.user.create({ data: { id: 'referrer', email: 'sam@example.com', name: 'Sam' } });
    await state.db.referralCode.create({ data: { userId: 'referrer', code: 'sam7k2q' } });
  }
  const headers = (cookie: string) => new Headers({ cookie });

  it('stores the referral once from a valid pq_ref cookie', async () => {
    await seedCode();
    const result = await attributeReferralAtSignup(
      { id: 'friend', email: 'friend@example.com' },
      headers('pq_ref=sam7k2q'),
    );
    expect(result.status).toBe('created');
    const again = await attributeReferralAtSignup(
      { id: 'friend', email: 'friend@example.com' },
      headers('pq_ref=sam7k2q'),
    );
    expect(again.status).toBe('already_referred');
    expect(state.db.referral.rows).toHaveLength(1);
    expect(await getProTrialDaysForUser('friend')).toBe(14);
    expect(await getProTrialDaysForUser('someone-else')).toBe(7);
  });

  it('ignores missing or unknown codes and blocks self-referrals', async () => {
    await seedCode();
    expect(
      (await attributeReferralAtSignup({ id: 'a', email: 'a@x.com' }, headers(''))).status,
    ).toBe('no_cookie');
    expect(
      (await attributeReferralAtSignup({ id: 'a', email: 'a@x.com' }, headers('pq_ref=nobody99')))
        .status,
    ).toBe('unknown_code');
    expect(
      (
        await attributeReferralAtSignup(
          { id: 'new-id', email: 'Sam+2@example.com' },
          headers('pq_ref=sam7k2q'),
        )
      ).status,
    ).toBe('self_referral');
    expect(state.db.referral.rows).toHaveLength(0);
  });

  it('creates one unique code per user and retries on collisions', async () => {
    await state.db.referralCode.create({ data: { userId: 'other', code: 'placeholder' } });
    const create = state.db.referralCode.create.bind(state.db.referralCode);
    let calls = 0;
    state.db.referralCode.create = async (args) => {
      calls += 1;
      if (calls === 1) throw Object.assign(new Error('dup'), { code: 'P2002' });
      return create(args);
    };
    const code = await getOrCreateReferralCode('u1', { name: 'Ana' });
    expect(calls).toBe(2);
    expect(code.code).toMatch(/^ana[a-z2-9]{4}$/);
    expect((await getOrCreateReferralCode('u1')).id).toBe(code.id);
  });
});
