// @polsia:user-owned — trial verification gate preserves paid access.
// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getProTrial: vi.fn(),
  userFindUnique: vi.fn(),
  qaUserAccountFindUnique: vi.fn(),
  trialUpdateMany: vi.fn(),
  subscriptionStatus: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/pro-trial', () => ({ getProTrial: mocks.getProTrial }));
vi.mock('@/lib/db', () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    qaUserAccount: { findUnique: mocks.qaUserAccountFindUnique },
    proTrial: { updateMany: mocks.trialUpdateMany },
  },
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  getSubscriptionStatus: mocks.subscriptionStatus,
}));

import { reserveTrialUsage } from '@/lib/business/pro-trial-usage';
import { TRIAL_EMAIL_VERIFICATION_MESSAGE } from '@/lib/contracts/pro-trial';

const activeTrial = {
  id: 'trial-1',
  userId: 'qa-user',
  startedAt: new Date('2026-10-20T00:00:00.000Z'),
  endsAt: new Date('2026-11-20T00:00:00.000Z'),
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
});
