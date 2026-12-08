// @polsia:user-owned — trial verification gate preserves paid access.
// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getProTrial: vi.fn(),
  userFindUnique: vi.fn(),
  qaUserAccountFindUnique: vi.fn(),
  trialUpdateMany: vi.fn(),
  holidayPurchaseFindUnique: vi.fn(),
  subscriptionStatus: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/pro-trial', () => ({ getProTrial: mocks.getProTrial }));
vi.mock('@/lib/db', () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    qaUserAccount: { findUnique: mocks.qaUserAccountFindUnique },
    proTrial: { updateMany: mocks.trialUpdateMany },
    proHolidayAnnualPurchase: { findUnique: mocks.holidayPurchaseFindUnique },
  },
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  getSubscriptionStatus: mocks.subscriptionStatus,
}));

import { releaseTrialUsage, reserveTrialUsage } from '@/lib/business/pro-trial-usage';
import { TRIAL_EMAIL_VERIFICATION_MESSAGE } from '@/lib/contracts/pro-trial';

const activeTrial = {
  id: 'trial-1',
  userId: 'qa-user',
  // Relative to now so the trial is always in progress whenever the suite runs.
  startedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
  endsAt: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
  sendCount: 0,
  reminderCount: 0,
  convertedAt: null,
};

describe('trial send email verification gate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getProTrial.mockResolvedValue(activeTrial);
    mocks.userFindUnique.mockResolvedValue({
      email: 'qa-user@example.invalid',
      emailVerified: false,
    });
    mocks.qaUserAccountFindUnique.mockResolvedValue({ kind: 'free_user' });
    mocks.trialUpdateMany.mockResolvedValue({ count: 1 });
    mocks.holidayPurchaseFindUnique.mockResolvedValue(null);
  });

  it('blocks an unverified trial account with the existing verification notice', async () => {
    await expect(reserveTrialUsage('qa-user', 'send')).rejects.toMatchObject({
      name: 'TrialUsageError',
      code: 'email_unverified',
      message: TRIAL_EMAIL_VERIFICATION_MESSAGE,
      status: 403,
    });
  });

  it('allows an unverified paid account to send without reserving trial usage', async () => {
    mocks.qaUserAccountFindUnique.mockResolvedValue({ kind: 'pro_business' });

    await expect(reserveTrialUsage('qa-user', 'send')).resolves.toEqual({
      trialId: null,
      kind: 'send',
      reserved: false,
    });
  });

  it('lets a verified trial account resend an already-sent document without using a send', async () => {
    mocks.userFindUnique.mockResolvedValue({
      email: 'qa-user@example.invalid',
      emailVerified: true,
    });
    mocks.getProTrial.mockResolvedValue({ ...activeTrial, sendCount: 10 });

    const reservation = await reserveTrialUsage('qa-user', 'send', { alreadySent: true });
    expect(reservation).toEqual({
      trialId: 'trial-1',
      kind: 'send',
      reserved: true,
      counted: false,
    });
    expect(mocks.trialUpdateMany).not.toHaveBeenCalled();

    await releaseTrialUsage(reservation);
    expect(mocks.trialUpdateMany).not.toHaveBeenCalled();
  });

  it('still blocks an unverified account from resending', async () => {
    await expect(reserveTrialUsage('qa-user', 'send', { alreadySent: true })).rejects.toMatchObject(
      { code: 'email_unverified' },
    );
  });
});
