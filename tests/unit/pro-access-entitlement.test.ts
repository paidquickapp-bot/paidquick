// @polsia:user-owned — shared dashboard and invoice entitlement coverage.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findQaUserAccount: vi.fn(),
  findHolidayPurchase: vi.fn(),
  getProTrial: vi.fn(),
  getSubscriptionStatus: vi.fn(),
  requireAuth: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    qaUserAccount: { findUnique: mocks.findQaUserAccount },
    proHolidayAnnualPurchase: { findUnique: mocks.findHolidayPurchase },
  },
}));
vi.mock('@/lib/require-auth', () => ({ requireAuth: mocks.requireAuth }));
vi.mock('@/lib/business/pro-trial', () => ({ getProTrial: mocks.getProTrial }));
vi.mock('@/lib/stripe-billing/client', () => ({
  getSubscriptionStatus: mocks.getSubscriptionStatus,
}));

import {
  hasProEntitlement,
  isQaProBusiness,
} from '@/lib/business/pro-access';

const user = { id: 'user-1', email: 'owner@example.test' };

describe('shared PaidQuick Pro entitlement', () => {
  beforeEach(() => {
    mocks.findQaUserAccount.mockReset().mockResolvedValue(null);
    mocks.findHolidayPurchase.mockReset().mockResolvedValue(null);
    mocks.getProTrial.mockReset().mockResolvedValue(null);
    mocks.getSubscriptionStatus.mockReset().mockResolvedValue({
      active: false,
      status: 'not_found',
    });
    mocks.requireAuth.mockReset();
  });

  it('grants a comped QA Pro business access without a Stripe lookup', async () => {
    mocks.findQaUserAccount.mockResolvedValue({ kind: 'pro_business' });

    await expect(hasProEntitlement(user)).resolves.toBe(true);
    await expect(isQaProBusiness(user.id)).resolves.toBe(true);
    expect(mocks.getSubscriptionStatus).not.toHaveBeenCalled();
  });

  it('grants a trialing Stripe subscription using the billing module access verdict', async () => {
    mocks.getSubscriptionStatus.mockResolvedValue({
      active: true,
      status: 'trialing',
    });

    await expect(hasProEntitlement(user)).resolves.toBe(true);
    expect(mocks.getSubscriptionStatus).toHaveBeenCalledWith({ email: user.email });
  });

  it('keeps an inactive Stripe subscription on the Free entitlement', async () => {
    mocks.getSubscriptionStatus.mockResolvedValue({
      active: false,
      status: 'canceled',
    });

    await expect(hasProEntitlement(user)).resolves.toBe(false);
  });

  it('grants access only while the Holiday one-time purchase is within its saved dates', async () => {
    const now = new Date();
    mocks.findHolidayPurchase.mockResolvedValueOnce({
      accessStartsAt: new Date(now.getTime() - 1000),
      accessEndsAt: new Date(now.getTime() + 1000),
    });

    await expect(hasProEntitlement(user)).resolves.toBe(true);
    expect(mocks.getSubscriptionStatus).not.toHaveBeenCalled();

    mocks.findHolidayPurchase.mockResolvedValueOnce({
      accessStartsAt: new Date(now.getTime() - 2000),
      accessEndsAt: new Date(now.getTime() - 1000),
    });
    await expect(hasProEntitlement(user)).resolves.toBe(false);
  });
});
