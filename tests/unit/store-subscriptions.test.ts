// @vitest-environment node
// @polsia:user-owned — App Store / Google Play Pro (RevenueCat) entitlement parsing and precedence.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  storeRow: null as null | {
    active: boolean;
    expiresAt: Date | null;
    store: string;
  },
  stripeCalls: 0,
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    user: { findFirst: async () => ({ id: 'user_1' }) },
    storeSubscription: { findUnique: async () => state.storeRow },
  },
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  getSubscriptionStatus: async () => {
    state.stripeCalls += 1;
    return { active: false, status: 'not_found' };
  },
}));

import { getBillingStatus } from '@/lib/business/billing-status';
import {
  entitlementFromSubscriber,
  isStorePlanLabel,
  storePlanLabel,
} from '@/lib/business/store-subscriptions';

const now = new Date('2026-11-02T12:00:00Z');

beforeEach(() => {
  state.storeRow = null;
  state.stripeCalls = 0;
});

describe('entitlementFromSubscriber', () => {
  it('reads an active App Store Pro subscription', () => {
    const result = entitlementFromSubscriber(
      {
        subscriber: {
          entitlements: {
            pro: { expires_date: '2026-12-02T12:00:00Z', product_identifier: 'pq_pro_monthly' },
          },
          subscriptions: {
            pq_pro_monthly: { store: 'app_store', unsubscribe_detected_at: null, is_sandbox: true },
          },
        },
      },
      now,
    );
    expect(result).toMatchObject({
      active: true,
      store: 'app_store',
      productId: 'pq_pro_monthly',
      willRenew: true,
      environment: 'SANDBOX',
    });
  });

  it('marks an expired or cancelled Google Play subscription correctly', () => {
    const result = entitlementFromSubscriber(
      {
        subscriber: {
          entitlements: {
            pro: { expires_date: '2026-11-01T12:00:00Z', product_identifier: 'pq_pro_annual' },
          },
          subscriptions: {
            pq_pro_annual: { store: 'play_store', unsubscribe_detected_at: '2026-10-20T00:00:00Z' },
          },
        },
      },
      now,
    );
    expect(result).toMatchObject({ active: false, store: 'play_store', willRenew: false });
  });

  it('ignores Stripe or promotional entitlements that are not store purchases', () => {
    expect(
      entitlementFromSubscriber({
        subscriber: {
          entitlements: {
            pro: { expires_date: null, product_identifier: 'rc_promo_pro_lifetime' },
          },
          subscriptions: { rc_promo_pro_lifetime: { store: 'promotional' } },
        },
      }),
    ).toBeNull();
    expect(entitlementFromSubscriber({ subscriber: { entitlements: {} } })).toBeNull();
  });

  it('labels store plans so billing pages can tell them apart', () => {
    expect(isStorePlanLabel(storePlanLabel('app_store'))).toBe('app_store');
    expect(isStorePlanLabel(storePlanLabel('play_store'))).toBe('play_store');
    expect(isStorePlanLabel('PaidQuick Pro — monthly')).toBeNull();
  });
});

describe('getBillingStatus', () => {
  it('uses an active store subscription before Stripe', async () => {
    state.storeRow = { active: true, expiresAt: new Date('2099-01-01'), store: 'app_store' };
    const status = await getBillingStatus({ email: 'pro@example.com' });
    expect(status).toMatchObject({ active: true, plan: 'PaidQuick Pro — App Store' });
    expect(state.stripeCalls).toBe(0);
  });

  it('falls back to Stripe when the store subscription has expired', async () => {
    state.storeRow = { active: true, expiresAt: new Date('2020-01-01'), store: 'play_store' };
    const status = await getBillingStatus({ email: 'pro@example.com' });
    expect(status.active).toBe(false);
    expect(state.stripeCalls).toBe(1);
  });
});
