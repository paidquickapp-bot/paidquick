// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findHolidayPurchase: vi.fn(),
  findQaAccount: vi.fn(),
  findUser: vi.fn(),
  getProTrial: vi.fn(),
  getSubscriptionStatus: vi.fn(),
  updateTrial: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/pro-trial', () => ({ getProTrial: mocks.getProTrial }));
vi.mock('@/lib/db', () => ({
  prisma: {
    proHolidayAnnualPurchase: { findUnique: mocks.findHolidayPurchase },
    proTrial: { updateMany: mocks.updateTrial },
    qaUserAccount: { findUnique: mocks.findQaAccount },
    user: { findUnique: mocks.findUser },
  },
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  getSubscriptionStatus: mocks.getSubscriptionStatus,
}));

import { getTrialAccountState } from '@/lib/business/pro-trial-usage';

describe('one-time Holiday annual account state', () => {
  beforeEach(() => {
    mocks.findHolidayPurchase.mockReset().mockResolvedValue(null);
    mocks.findQaAccount.mockReset().mockResolvedValue(null);
    mocks.findUser
      .mockReset()
      .mockResolvedValue({ email: 'buyer@example.test', emailVerified: true });
    mocks.getProTrial.mockReset().mockResolvedValue(null);
    mocks.getSubscriptionStatus
      .mockReset()
      .mockResolvedValue({ active: false, status: 'not_found' });
    mocks.updateTrial.mockReset().mockResolvedValue({ count: 1 });
  });

  it('marks active one-time Pro access as paid for the dashboard account state', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-27T08:15:00.000Z'));
    mocks.findHolidayPurchase.mockResolvedValue({
      accessStartsAt: new Date('2026-10-27T08:15:00.000Z'),
      accessEndsAt: new Date('2027-10-27T08:15:00.000Z'),
    });

    const state = await getTrialAccountState('user-1');
    vi.useRealTimers();

    expect(state).toMatchObject({ paid: true, converted: true, billingKnown: true });
  });

  it('preserves an active free trial before the purchased year starts', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-27T08:15:00.000Z'));
    mocks.getProTrial.mockResolvedValue({
      id: 'trial-1',
      startedAt: new Date('2026-10-20T08:15:00.000Z'),
      endsAt: new Date('2026-10-30T08:15:00.000Z'),
      convertedAt: null,
    });
    mocks.findHolidayPurchase.mockResolvedValue({
      accessStartsAt: new Date('2026-10-30T08:15:00.000Z'),
      accessEndsAt: new Date('2027-10-30T08:15:00.000Z'),
    });

    const state = await getTrialAccountState('user-1');
    vi.useRealTimers();

    expect(state).toMatchObject({ active: true, paid: false, converted: false });
    expect(mocks.updateTrial).not.toHaveBeenCalled();
  });
});
