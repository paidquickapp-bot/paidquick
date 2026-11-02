// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getProTrial: vi.fn(),
  grantPurchase: vi.fn(),
  requireAuth: vi.fn(),
  verifyCheckoutSession: vi.fn(),
  getSubscriptionStatus: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/require-auth', () => ({ requireAuth: mocks.requireAuth }));
vi.mock('@/lib/business/pro-trial', () => ({ getProTrial: mocks.getProTrial }));
vi.mock('@/lib/business/pro-holiday-purchase', () => ({
  grantHolidayAnnualPurchase: mocks.grantPurchase,
}));
vi.mock('@/lib/business/product-events', () => ({
  getCampaignAttributionFromHeaders: vi.fn(() => undefined),
  getVisitorIdFromHeaders: vi.fn(() => undefined),
  recordProLifecycleEvent: vi.fn(),
}));
vi.mock('@/lib/business/store-subscriptions', () => ({
  getStoreSubscriptionStatus: async () => null,
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  getSubscriptionStatus: mocks.getSubscriptionStatus,
  verifyCheckoutSession: mocks.verifyCheckoutSession,
}));

import { GET } from '@/app/api/pro/verify/route';

const user = { id: 'user-1', email: 'buyer@example.test' };
const paidAt = new Date('2026-10-27T08:15:00.000Z');
const purchase = {
  paidAt,
  accessStartsAt: paidAt,
  accessEndsAt: new Date('2027-10-27T08:15:00.000Z'),
};

function request(): Request {
  return new Request('https://paidquick.test/api/pro/verify?session_id=cs_1');
}

describe('Holiday annual one-time checkout verification', () => {
  beforeEach(() => {
    mocks.getProTrial.mockReset().mockResolvedValue(null);
    mocks.grantPurchase.mockReset().mockResolvedValue(purchase);
    mocks.requireAuth.mockReset().mockResolvedValue(user);
    mocks.verifyCheckoutSession.mockReset().mockResolvedValue({
      verified: true,
      payment: {
        customer_email: user.email,
        product_name: 'Holiday annual (one-time)',
        gross_amount_usd: 39,
        paid_at: paidAt.toISOString(),
      },
    });
    mocks.getSubscriptionStatus.mockReset();
  });

  it('fulfills only the verified $39 one-time payment and returns its Pro end date', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(paidAt.getTime() + 1));
    const response = await GET(request());
    vi.useRealTimers();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      active: true,
      status: 'one_time',
      plan: 'holiday_annual',
      currentPeriodEnd: '2027-10-27T08:15:00.000Z',
      proAccessEndsAt: '2027-10-27T08:15:00.000Z',
      state: 'confirmed',
    });
    expect(mocks.grantPurchase).toHaveBeenCalledWith({
      userId: user.id,
      checkoutSessionId: 'cs_1',
      paidAt,
    });
    expect(mocks.getSubscriptionStatus).not.toHaveBeenCalled();
  });

  it('fulfills the renamed "1 year prepaid" product the same way', async () => {
    mocks.verifyCheckoutSession.mockResolvedValue({
      verified: true,
      payment: {
        customer_email: user.email,
        product_name: 'PaidQuick Pro — 1 year prepaid',
        gross_amount_usd: 39,
        paid_at: paidAt.toISOString(),
      },
    });
    vi.useFakeTimers();
    vi.setSystemTime(new Date(paidAt.getTime() + 1));
    const response = await GET(request());
    vi.useRealTimers();

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ active: true, status: 'one_time' });
    expect(mocks.grantPurchase).toHaveBeenCalledOnce();
    expect(mocks.getSubscriptionStatus).not.toHaveBeenCalled();
  });

  it('preserves a still-active trial after purchase and keeps the paid-year end date', async () => {
    const trial = {
      startedAt: new Date('2026-10-20T08:15:00.000Z'),
      endsAt: new Date(Date.now() + 60_000),
    };
    mocks.getProTrial.mockResolvedValue(trial);
    mocks.grantPurchase.mockResolvedValue({ ...purchase, accessStartsAt: trial.endsAt });

    const response = await GET(request());
    const body = await response.json();

    expect(body).toMatchObject({
      active: true,
      status: 'trialing',
      plan: 'trial',
      currentPeriodEnd: trial.endsAt.toISOString(),
      trialEndsAt: trial.endsAt.toISOString(),
      proAccessEndsAt: purchase.accessEndsAt.toISOString(),
      state: 'confirmed',
    });
  });

  it('does not grant access when the verified gross payment is not exactly $39', async () => {
    mocks.verifyCheckoutSession.mockResolvedValue({
      verified: true,
      payment: {
        customer_email: user.email,
        product_name: 'Holiday annual (one-time)',
        gross_amount_usd: 38.99,
        paid_at: paidAt.toISOString(),
      },
    });

    const response = await GET(request());

    expect(response.status).toBe(409);
    expect(mocks.grantPurchase).not.toHaveBeenCalled();
  });
});
