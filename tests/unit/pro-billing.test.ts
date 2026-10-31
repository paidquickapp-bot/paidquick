import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  class StripeBillingConfigurationError extends Error {}
  class StripeBillingNotEnabledError extends Error {}
  class StripeBillingOnboardingError extends Error {}

  return {
    createCheckoutSession: vi.fn(),
    createCustomerPortalSession: vi.fn(),
    findQaUserAccount: vi.fn(),
    findHolidayPurchase: vi.fn(),
    getProTrial: vi.fn(),
    requireAuth: vi.fn(),
    StripeBillingConfigurationError,
    StripeBillingNotEnabledError,
    StripeBillingOnboardingError,
  };
});

vi.mock('@/lib/require-auth', () => ({ requireAuth: mocks.requireAuth }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/pro-trial', () => ({ getProTrial: mocks.getProTrial }));
vi.mock('@/lib/db', () => ({
  prisma: {
    qaUserAccount: { findUnique: mocks.findQaUserAccount },
    proHolidayAnnualPurchase: { findUnique: mocks.findHolidayPurchase },
  },
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  createCheckoutSession: mocks.createCheckoutSession,
  createCustomerPortalSession: mocks.createCustomerPortalSession,
  StripeBillingConfigurationError: mocks.StripeBillingConfigurationError,
  StripeBillingNotEnabledError: mocks.StripeBillingNotEnabledError,
  StripeBillingOnboardingError: mocks.StripeBillingOnboardingError,
}));

import { POST as checkout } from '@/app/api/pro/checkout/route';
import { POST as portal } from '@/app/api/pro/portal/route';
import {
  formatProDate,
  getProStatusDisclosure,
  getProTrialDisclosure,
  getProTrialEndDate,
} from '@/lib/business/pro';

const user = { id: 'user-1', email: 'ada@example.test' };

function request(path: string) {
  return new Request(`https://paidquickapp.com${path}`, { method: 'POST' });
}

describe('PaidQuick Pro billing', () => {
  beforeEach(() => {
    mocks.requireAuth.mockReset();
    mocks.getProTrial.mockReset().mockResolvedValue(null);
    mocks.findQaUserAccount.mockReset().mockResolvedValue(null);
    mocks.findHolidayPurchase.mockReset().mockResolvedValue(null);
    mocks.createCheckoutSession.mockReset();
    mocks.createCustomerPortalSession.mockReset();
    mocks.requireAuth.mockResolvedValue(user);
    mocks.createCheckoutSession.mockResolvedValue({ url: 'https://checkout.example/session' });
    mocks.createCustomerPortalSession.mockResolvedValue({ url: 'https://billing.example/portal' });
  });

  it('calculates and formats the seven-day trial disclosure', () => {
    const start = new Date('2026-01-01T12:00:00.000Z');

    expect(getProTrialEndDate(start).toISOString()).toBe('2026-01-08T12:00:00.000Z');
    expect(formatProDate(getProTrialEndDate(start))).toBe('Jan 8, 2026');
    expect(getProTrialDisclosure(start)).toBe(
      'Your 7-day free trial ends Jan 8, 2026. Choose $5/month if you want to continue with Pro.',
    );
    expect(getProTrialDisclosure(start, 'year')).toBe(
      'Your 7-day free trial ends Jan 8, 2026. Choose $39/year if you want to continue with Pro.',
    );
    expect(getProStatusDisclosure('trialing', '2026-01-06T12:00:00.000Z')).toBe(
      'Trial ends Jan 6, 2026.',
    );
    // Older subscriptions may still renew at their original price, so none is stated.
    expect(getProStatusDisclosure('active', '2026-02-08T12:00:00.000Z', 'month')).toBe(
      'Next renewal Feb 8, 2026.',
    );
  });

  it('routes the monthly choice to the $5/month recurring checkout', async () => {
    const response = await checkout(request('/api/pro/checkout'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: 'https://checkout.example/session' });
    expect(mocks.createCheckoutSession).toHaveBeenCalledWith({
      amountUsd: 5,
      name: 'PaidQuick Pro — monthly',
      recurring: { interval: 'month' },
      customerEmail: user.email,
      metadata: { pro_plan: 'monthly' },
      successUrl: 'https://www.paidquickapp.com/pro/success?session_id={CHECKOUT_SESSION_ID}',
      cancelUrl: 'https://www.paidquickapp.com/pro?checkout=cancelled',
    });
    const checkoutInput = mocks.createCheckoutSession.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(checkoutInput).not.toHaveProperty('cancel_at_period_end');
    expect(checkoutInput).not.toHaveProperty('cancelAtPeriodEnd');
    expect(checkoutInput).not.toHaveProperty('cancelAt');
  });

  it.each([true, false])(
    'ignores the legacy holidayDeal flag (%s) for the monthly plan',
    async (holidayDeal) => {
      const response = await checkout(
        new Request('https://paidquickapp.com/api/pro/checkout', {
          method: 'POST',
          body: JSON.stringify({ plan: 'monthly', holidayDeal }),
          headers: new Headers([['content-type', 'application/json']]),
        }),
      );

      expect(response.status).toBe(200);
      expect(mocks.createCheckoutSession).toHaveBeenCalledWith(
        expect.objectContaining({
          amountUsd: 5,
          name: 'PaidQuick Pro — monthly',
          recurring: { interval: 'month' },
          metadata: { pro_plan: 'monthly' },
        }),
      );
    },
  );

  it('keeps the original app-trial end when creating a scheduled subscription', async () => {
    const now = new Date('2026-10-26T12:00:00.000Z');
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const endsAt = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000 + 1);
    mocks.getProTrial.mockResolvedValue({ endsAt });

    try {
      const response = await checkout(
        new Request('https://paidquickapp.com/api/pro/checkout', {
          method: 'POST',
          body: JSON.stringify({ plan: 'monthly' }),
          headers: new Headers([['content-type', 'application/json']]),
        }),
      );

      expect(response.status).toBe(200);
      expect(mocks.createCheckoutSession).toHaveBeenCalledWith({
        amountUsd: 5,
        name: 'PaidQuick Pro — monthly',
        recurring: { interval: 'month' },
        trialPeriodDays: 3,
        customerEmail: user.email,
        metadata: {
          pro_plan: 'monthly',
          app_trial_ends_at: endsAt.toISOString(),
        },
        successUrl: 'https://www.paidquickapp.com/pro/success?session_id={CHECKOUT_SESSION_ID}',
        cancelUrl: 'https://www.paidquickapp.com/pro?checkout=cancelled',
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('switches a prepaid year to $5/month billed from the date the year ends', async () => {
    const now = new Date('2026-10-27T08:00:00.000Z');
    const accessEndsAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    vi.useFakeTimers();
    vi.setSystemTime(now);
    mocks.findHolidayPurchase.mockResolvedValue({ accessEndsAt });
    try {
      const response = await checkout(
        new Request('https://paidquickapp.com/api/pro/checkout', {
          method: 'POST',
          body: JSON.stringify({ plan: 'monthly', continueHolidayAnnual: true }),
          headers: new Headers([['content-type', 'application/json']]),
        }),
      );

      expect(response.status).toBe(200);
      expect(mocks.createCheckoutSession).toHaveBeenCalledWith({
        amountUsd: 5,
        name: 'PaidQuick Pro — monthly',
        recurring: { interval: 'month' },
        trialPeriodDays: 30,
        customerEmail: user.email,
        metadata: {
          pro_plan: 'monthly',
          pro_continuation: 'holiday_annual_one_time',
          pro_continuation_starts_at: accessEndsAt.toISOString(),
        },
        successUrl: 'https://www.paidquickapp.com/pro/success?session_id={CHECKOUT_SESSION_ID}',
        cancelUrl: 'https://www.paidquickapp.com/pro?checkout=cancelled',
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('has no pricing cutoff: the $39 year is available after Dec 31, 2026', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-03-01T12:00:00.000Z'));
    try {
      for (const holidayDeal of [true, false]) {
        const response = await checkout(
          new Request('https://paidquickapp.com/api/pro/checkout', {
            method: 'POST',
            body: JSON.stringify({ plan: 'annual', holidayDeal }),
            headers: new Headers([['content-type', 'application/json']]),
          }),
        );
        expect(response.status).toBe(200);
      }
      expect(mocks.createCheckoutSession).toHaveBeenCalledTimes(2);
      for (const call of mocks.createCheckoutSession.mock.calls) {
        expect(call[0]).toMatchObject({ amountUsd: 39, allowPromotionCodes: false });
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it('creates the $39 one-time prepaid year checkout without recurring, trial, or promo inputs', async () => {
    const response = await checkout(
      new Request('https://paidquickapp.com/api/pro/checkout', {
        method: 'POST',
        body: JSON.stringify({ plan: 'annual' }),
        headers: new Headers([['content-type', 'application/json']]),
      }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: 'https://checkout.example/session' });
    expect(mocks.createCheckoutSession).toHaveBeenCalledWith({
      amountUsd: 39,
      name: 'PaidQuick Pro — 1 year prepaid',
      allowPromotionCodes: false,
      customerEmail: user.email,
      metadata: {
        pro_plan: 'annual',
        pro_offer: 'yearly_prepaid',
        pro_offer_type: 'one_time',
      },
      successUrl: 'https://www.paidquickapp.com/pro/success?session_id={CHECKOUT_SESSION_ID}',
      cancelUrl: 'https://www.paidquickapp.com/pro?checkout=cancelled',
    });
    const checkoutInput = mocks.createCheckoutSession.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(checkoutInput).not.toHaveProperty('recurring');
    expect(checkoutInput).not.toHaveProperty('trialPeriodDays');
    expect(checkoutInput).not.toHaveProperty('schedule');
    expect(checkoutInput).not.toHaveProperty('coupon');
  });

  it('keeps the trial end date in prepaid year metadata without scheduling the one-time charge', async () => {
    const endsAt = new Date('2026-11-02T12:00:00.000Z');
    mocks.getProTrial.mockResolvedValue({ endsAt });

    const response = await checkout(
      new Request('https://paidquickapp.com/api/pro/checkout', {
        method: 'POST',
        body: JSON.stringify({ plan: 'annual', holidayDeal: true }),
        headers: new Headers([['content-type', 'application/json']]),
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.createCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        amountUsd: 39,
        allowPromotionCodes: false,
        metadata: {
          pro_plan: 'annual',
          pro_offer: 'yearly_prepaid',
          pro_offer_type: 'one_time',
          app_trial_ends_at: endsAt.toISOString(),
        },
      }),
    );
    const checkoutInput = mocks.createCheckoutSession.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(checkoutInput).not.toHaveProperty('recurring');
    expect(checkoutInput).not.toHaveProperty('trialPeriodDays');
  });

  it('refuses another prepaid year while more than 30 days remain on the current one', async () => {
    const now = new Date('2026-10-27T08:00:00.000Z');
    vi.useFakeTimers();
    vi.setSystemTime(now);
    mocks.findHolidayPurchase.mockResolvedValue({
      accessEndsAt: new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000),
    });
    try {
      const response = await checkout(
        new Request('https://paidquickapp.com/api/pro/checkout', {
          method: 'POST',
          body: JSON.stringify({ plan: 'annual', continueHolidayAnnual: true }),
          headers: new Headers([['content-type', 'application/json']]),
        }),
      );

      expect(response.status).toBe(409);
      expect(mocks.createCheckoutSession).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    { label: 'within 30 days of expiry', offsetDays: 30 },
    { label: 'after expiry', offsetDays: -10 },
  ])('sells the next prepaid year $label', async ({ offsetDays }) => {
    const now = new Date('2026-10-27T08:00:00.000Z');
    const accessEndsAt = new Date(now.getTime() + offsetDays * 24 * 60 * 60 * 1000);
    vi.useFakeTimers();
    vi.setSystemTime(now);
    mocks.findHolidayPurchase.mockResolvedValue({ accessEndsAt });
    try {
      const response = await checkout(
        new Request('https://paidquickapp.com/api/pro/checkout', {
          method: 'POST',
          body: JSON.stringify({ plan: 'annual', continueHolidayAnnual: true }),
          headers: new Headers([['content-type', 'application/json']]),
        }),
      );

      expect(response.status).toBe(200);
      expect(mocks.createCheckoutSession).toHaveBeenCalledWith({
        amountUsd: 39,
        name: 'PaidQuick Pro — 1 year prepaid',
        allowPromotionCodes: false,
        customerEmail: user.email,
        metadata: {
          pro_plan: 'annual',
          pro_offer: 'yearly_prepaid',
          pro_offer_type: 'one_time',
          pro_renewal_of_access_ending_at: accessEndsAt.toISOString(),
        },
        successUrl: 'https://www.paidquickapp.com/pro/success?session_id={CHECKOUT_SESSION_ID}',
        cancelUrl: 'https://www.paidquickapp.com/pro?checkout=cancelled',
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it('creates the hosted portal from the authenticated email and trusted return URL', async () => {
    const response = await portal(request('/api/pro/portal'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: 'https://billing.example/portal' });
    expect(mocks.createCustomerPortalSession).toHaveBeenCalledWith({
      customerEmail: user.email,
      returnUrl: 'https://www.paidquickapp.com/pro',
    });
  });

  it('returns JSON 401 for unauthenticated checkout and portal calls', async () => {
    mocks.requireAuth
      .mockRejectedValueOnce(Response.json({ error: 'Unauthorized' }, { status: 401 }))
      .mockRejectedValueOnce(Response.json({ error: 'Unauthorized' }, { status: 401 }));

    const [checkoutResponse, portalResponse] = await Promise.all([
      checkout(request('/api/pro/checkout')),
      portal(request('/api/pro/portal')),
    ]);

    expect(checkoutResponse.status).toBe(401);
    expect(await checkoutResponse.json()).toEqual({ error: 'Unauthorized' });
    expect(portalResponse.status).toBe(401);
    expect(await portalResponse.json()).toEqual({ error: 'Unauthorized' });
    expect(mocks.createCheckoutSession).not.toHaveBeenCalled();
    expect(mocks.createCustomerPortalSession).not.toHaveBeenCalled();
  });
});
