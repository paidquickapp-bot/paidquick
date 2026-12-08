// @polsia:user-owned — focused route coverage for trusted Pro lifecycle telemetry.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  getCampaignAttributionFromHeaders: vi.fn(() => undefined),
  getSubscriptionStatus: vi.fn(),
  getVisitorIdFromHeaders: vi.fn(() => undefined),
  isQaProBusiness: vi.fn(),
  recordProLifecycleEvent: vi.fn(),
  requireAuth: vi.fn(),
  verifyCheckoutSession: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/require-auth', () => ({ requireAuth: routeMocks.requireAuth }));
vi.mock('@/lib/business/pro-access', () => ({
  isOwnerAccount: (user: { role?: string | null }) => user.role === 'admin',
  isQaProBusiness: routeMocks.isQaProBusiness,
}));
vi.mock('@/lib/business/product-events', () => ({
  getCampaignAttributionFromHeaders: routeMocks.getCampaignAttributionFromHeaders,
  getVisitorIdFromHeaders: routeMocks.getVisitorIdFromHeaders,
  recordProLifecycleEvent: routeMocks.recordProLifecycleEvent,
}));
// The status route reads billing through billing-status and checks trial and holiday records;
// these scenarios have neither, so only the Stripe-backed status decides access.
vi.mock('@/lib/business/billing-status', () => ({
  getBillingStatus: (input: { email: string }) => routeMocks.getSubscriptionStatus(input),
}));
vi.mock('@/lib/business/pro-trial', () => ({
  getProTrial: vi.fn(async () => null),
  hasPreviousProTrial: vi.fn(async () => false),
}));
vi.mock('@/lib/db', () => ({
  prisma: {
    proHolidayAnnualPurchase: { findUnique: vi.fn(async () => null) },
    proTrialScreening: { findUnique: vi.fn(async () => null) },
  },
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  getSubscriptionStatus: routeMocks.getSubscriptionStatus,
  verifyCheckoutSession: routeMocks.verifyCheckoutSession,
}));

import { GET as getStatus } from '@/app/api/pro/status/route';
import { GET as verifyCheckout } from '@/app/api/pro/verify/route';

const user = { id: 'user-1', email: 'ada@example.test' };
const activeTrial = { active: true, status: 'trialing' as const };

function request(path: string) {
  return new Request(`https://paidquick.test${path}`);
}

describe('PaidQuick Pro lifecycle routes', () => {
  beforeEach(() => {
    routeMocks.getSubscriptionStatus.mockReset();
    routeMocks.isQaProBusiness.mockReset();
    routeMocks.recordProLifecycleEvent.mockReset();
    routeMocks.requireAuth.mockReset();
    routeMocks.verifyCheckoutSession.mockReset();

    routeMocks.requireAuth.mockResolvedValue(user);
    routeMocks.getSubscriptionStatus.mockResolvedValue(activeTrial);
    routeMocks.isQaProBusiness.mockResolvedValue(false);
    routeMocks.recordProLifecycleEvent.mockResolvedValue(undefined);
    routeMocks.verifyCheckoutSession.mockResolvedValue({
      verified: true,
      payment: { customer_email: user.email },
    });
  });

  it('records lifecycle telemetry only after status confirmation, not checkout creation', async () => {
    const response = await getStatus(request('/api/pro/status'));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ...activeTrial, trialEligible: false });
    expect(routeMocks.recordProLifecycleEvent).toHaveBeenCalledWith(
      user.id,
      activeTrial,
      undefined,
      undefined,
      undefined,
    );
  });

  it('reports comped QA Pro access without requiring a Stripe subscription', async () => {
    routeMocks.isQaProBusiness.mockResolvedValue(true);

    const response = await getStatus(request('/api/pro/status'));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      active: true,
      status: 'qa_pro',
      plan: 'qa_pro',
    });
    expect(routeMocks.getSubscriptionStatus).not.toHaveBeenCalled();
  });

  it('does not record an event for pending checkout verification', async () => {
    routeMocks.verifyCheckoutSession.mockResolvedValue({ verified: false });

    const response = await verifyCheckout(request('/api/pro/verify?session_id=session-1'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ active: false, state: 'pending' });
    expect(routeMocks.getSubscriptionStatus).not.toHaveBeenCalled();
    expect(routeMocks.recordProLifecycleEvent).not.toHaveBeenCalled();
  });

  it('rejects a verified checkout owned by a different account before checking subscription access', async () => {
    routeMocks.verifyCheckoutSession.mockResolvedValue({
      verified: true,
      payment: { customer_email: 'other@example.test' },
    });

    const response = await verifyCheckout(request('/api/pro/verify?session_id=session-1'));

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: 'This checkout does not belong to this account.',
    });
    expect(routeMocks.getSubscriptionStatus).not.toHaveBeenCalled();
    expect(routeMocks.recordProLifecycleEvent).not.toHaveBeenCalled();
  });

  it('does not grant access when the verified account subscription is inactive', async () => {
    const inactive = { active: false, status: 'canceled' as const };
    routeMocks.getSubscriptionStatus.mockResolvedValue(inactive);

    const response = await verifyCheckout(request('/api/pro/verify?session_id=session-1'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ...inactive, state: 'inactive' });
  });

  it('keeps confirmed billing access when telemetry persistence throws', async () => {
    routeMocks.recordProLifecycleEvent.mockRejectedValue(new Error('telemetry unavailable'));

    const statusResponse = await getStatus(request('/api/pro/status'));
    const verifyResponse = await verifyCheckout(request('/api/pro/verify?session_id=session-1'));

    expect(statusResponse.status).toBe(200);
    expect(await statusResponse.json()).toEqual({ ...activeTrial, trialEligible: false });
    expect(verifyResponse.status).toBe(200);
    expect(await verifyResponse.json()).toEqual({ ...activeTrial, state: 'confirmed' });
  });
});
