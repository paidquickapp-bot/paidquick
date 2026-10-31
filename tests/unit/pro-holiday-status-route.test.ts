// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findHolidayPurchase: vi.fn(),
  findTrialScreening: vi.fn(),
  getProTrial: vi.fn(),
  getSubscriptionStatus: vi.fn(),
  hasPreviousProTrial: vi.fn(),
  isQaProBusiness: vi.fn(),
  recordProLifecycleEvent: vi.fn(),
  requireAuth: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/require-auth', () => ({ requireAuth: mocks.requireAuth }));
vi.mock('@/lib/business/pro-access', () => ({
  isQaProBusiness: mocks.isQaProBusiness,
  isOwnerAccount: (user: { role?: string | null }) => user.role === 'admin',
}));
vi.mock('@/lib/business/pro-trial', () => ({
  getProTrial: mocks.getProTrial,
  hasPreviousProTrial: mocks.hasPreviousProTrial,
}));
vi.mock('@/lib/business/product-events', () => ({
  getCampaignAttributionFromHeaders: vi.fn(() => undefined),
  getVisitorIdFromHeaders: vi.fn(() => undefined),
  recordProLifecycleEvent: mocks.recordProLifecycleEvent,
}));
vi.mock('@/lib/db', () => ({
  prisma: {
    proHolidayAnnualPurchase: { findUnique: mocks.findHolidayPurchase },
    proTrialScreening: { findUnique: mocks.findTrialScreening },
  },
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  getSubscriptionStatus: mocks.getSubscriptionStatus,
}));

import { GET } from '@/app/api/pro/status/route';

const user = { id: 'user-1', email: 'buyer@example.test' };

function request(): Request {
  return new Request('https://paidquick.test/api/pro/status');
}

describe('Holiday annual Pro dashboard status', () => {
  beforeEach(() => {
    mocks.findHolidayPurchase.mockReset().mockResolvedValue(null);
    mocks.findTrialScreening.mockReset().mockResolvedValue(null);
    mocks.getProTrial.mockReset().mockResolvedValue(null);
    mocks.getSubscriptionStatus
      .mockReset()
      .mockResolvedValue({ active: false, status: 'not_found' });
    mocks.hasPreviousProTrial.mockReset().mockResolvedValue(false);
    mocks.isQaProBusiness.mockReset().mockResolvedValue(false);
    mocks.recordProLifecycleEvent.mockReset().mockResolvedValue(undefined);
    mocks.requireAuth.mockReset().mockResolvedValue(user);
  });

  it('shows the stored Pro end date during one-time access', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-27T08:15:00.000Z'));
    mocks.findHolidayPurchase.mockResolvedValue({
      paidAt: new Date('2026-10-27T08:15:00.000Z'),
      accessStartsAt: new Date('2026-10-27T08:15:00.000Z'),
      accessEndsAt: new Date('2027-10-27T08:15:00.000Z'),
    });

    const response = await GET(request());
    vi.useRealTimers();

    expect(await response.json()).toMatchObject({
      active: true,
      status: 'one_time',
      plan: 'holiday_annual',
      currentPeriodEnd: '2027-10-27T08:15:00.000Z',
      proAccessEndsAt: '2027-10-27T08:15:00.000Z',
    });
  });

  it('returns the account to Free when the one-time access end date has passed', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-10-27T08:15:00.000Z'));
    mocks.findHolidayPurchase.mockResolvedValue({
      paidAt: new Date('2026-10-27T08:15:00.000Z'),
      accessStartsAt: new Date('2026-10-27T08:15:00.000Z'),
      accessEndsAt: new Date('2027-10-27T08:15:00.000Z'),
    });

    const response = await GET(request());
    vi.useRealTimers();

    expect(await response.json()).toMatchObject({
      active: false,
      status: 'holiday_ended',
      plan: 'holiday_annual',
      currentPeriodEnd: '2027-10-27T08:15:00.000Z',
      trialEligible: false,
    });
  });

  it('keeps a purchased year on hold through the original trial end', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-27T08:15:00.000Z'));
    const trial = {
      startedAt: new Date('2026-10-20T08:15:00.000Z'),
      endsAt: new Date('2026-10-30T08:15:00.000Z'),
    };
    mocks.getProTrial.mockResolvedValue(trial);
    mocks.findHolidayPurchase.mockResolvedValue({
      paidAt: new Date('2026-10-27T08:15:00.000Z'),
      accessStartsAt: trial.endsAt,
      accessEndsAt: new Date('2027-10-30T08:15:00.000Z'),
    });

    const response = await GET(request());
    vi.useRealTimers();

    expect(await response.json()).toMatchObject({
      active: true,
      status: 'trialing',
      plan: 'trial',
      currentPeriodEnd: '2026-10-30T08:15:00.000Z',
      proAccessEndsAt: '2027-10-30T08:15:00.000Z',
    });
  });

  it('preserves the provider-recorded $5 monthly rate for an existing subscriber after the Holiday cutoff', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-01T05:00:00.001Z'));
    mocks.getSubscriptionStatus.mockResolvedValue({
      active: true,
      status: 'active',
      plan: 'monthly',
      monthly_amount: 5,
      current_period_end: '2027-02-01T05:00:00.000Z',
    });

    const response = await GET(request());
    const body = await response.json();
    vi.useRealTimers();

    expect(body).toMatchObject({ active: true, plan: 'monthly', monthlyAmount: 5 });
  });
});
