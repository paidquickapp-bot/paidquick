// @polsia:user-owned — reviewed-send revalidation and durable result coverage.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  guestFindMany: vi.fn(),
  userFindMany: vi.fn(),
  qaFindMany: vi.fn(),
  usageFindMany: vi.fn(),
  accountConsentFindMany: vi.fn(async () => [] as unknown[]),
  campaignFindUnique: vi.fn(),
  campaignUpdateMany: vi.fn(),
  campaignUpdate: vi.fn(),
  recipientUpdate: vi.fn(),
  recipientFindMany: vi.fn(),
  getSubscriptionStatus: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    guestInvoiceSession: { findMany: mocks.guestFindMany },
    user: { findMany: mocks.userFindMany },
    qaUserAccount: { findMany: mocks.qaFindMany },
    invoicePdfUsagePeriod: { findMany: mocks.usageFindMany },
    accountMarketingConsent: { findMany: mocks.accountConsentFindMany },
    reportEmailExclusion: {
      findMany: async () => [{ email: 'excluded@example.test' }],
    },
    proUpgradeCampaign: {
      findUnique: mocks.campaignFindUnique,
      updateMany: mocks.campaignUpdateMany,
      update: mocks.campaignUpdate,
    },
    proUpgradeCampaignRecipient: {
      update: mocks.recipientUpdate,
      findMany: mocks.recipientFindMany,
    },
  },
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  getSubscriptionStatus: mocks.getSubscriptionStatus,
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: mocks.sendEmail }));

import { sendReviewedProUpgradeCampaign } from '@/lib/business/pro-upgrade-campaign';

const campaignId = 'campaign-1';
const baseDate = new Date('2026-10-01T00:00:00.000Z');

function guest(id: string, email: string, optedOut = false) {
  return {
    id,
    email,
    accessTokenHash: `${id}-hash`,
    createdAt: baseDate,
    verifiedAt: baseDate,
    marketingOptIn: true,
    marketingOptedOutAt: optedOut ? new Date('2026-10-18T00:00:00.000Z') : null,
  };
}

function recipient(id: string, email: string) {
  return {
    id,
    campaignId,
    email,
    source: 'guest',
    sourceIds: { guestSessionIds: [id], userIds: [] },
    plan: 'free',
    pdfUsage: { limit: 3, guest: { used: 1, reserved: 0 }, signedIn: [] },
    affirmativeConsent: true,
    consentState: 'affirmative_guest',
    unsubscribed: false,
    eligible: true,
    exclusionReason: null,
    unsubscribeSessionId: id,
    status: 'eligible',
    resultReason: null,
    externalMessageId: null,
    sentAt: null,
    createdAt: baseDate,
    updatedAt: baseDate,
  };
}

describe('reviewed Pro upgrade campaign send', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    const initialRecipients = [
      recipient('guest-1', 'sent@example.test'),
      recipient('guest-2', 'withdrawn@example.test'),
      recipient('guest-3', 'failed@example.test'),
    ];
    const finalRecipients = initialRecipients.map((item) => ({ ...item }));
    mocks.guestFindMany.mockResolvedValue([
      guest('guest-1', 'sent@example.test'),
      guest('guest-2', 'withdrawn@example.test', true),
      guest('guest-3', 'failed@example.test'),
    ]);
    mocks.userFindMany.mockResolvedValue([]);
    mocks.qaFindMany.mockResolvedValue([]);
    mocks.usageFindMany.mockResolvedValue([]);
    mocks.getSubscriptionStatus.mockResolvedValue({ active: false, status: 'not_found' });
    mocks.campaignFindUnique
      .mockResolvedValueOnce({
        id: campaignId,
        createdByUserId: 'admin-1',
        status: 'preview',
        recipients: initialRecipients,
      })
      .mockResolvedValueOnce({
        id: campaignId,
        status: 'completed',
        previewedAt: baseDate,
        reviewedAt: baseDate,
        completedAt: baseDate,
        recipients: finalRecipients,
      });
    mocks.campaignUpdateMany.mockResolvedValue({ count: 1 });
    mocks.campaignUpdate.mockResolvedValue(undefined);
    mocks.recipientUpdate.mockImplementation(async ({ where, data }) => {
      const item = finalRecipients.find((candidate) => candidate.id === where.id);
      if (item) Object.assign(item, data);
      return item;
    });
    mocks.recipientFindMany.mockResolvedValue([
      { status: 'sent' },
      { status: 'suppressed' },
      { status: 'failed' },
    ]);
    mocks.sendEmail
      .mockResolvedValueOnce({ id: 'provider-message-1' })
      .mockRejectedValueOnce(new Error('provider unavailable'));
  });

  it('revalidates consent, sends only eligible records, and preserves result categories', async () => {
    const result = await sendReviewedProUpgradeCampaign({ campaignId, adminUserId: 'admin-1' });

    expect(mocks.sendEmail).toHaveBeenCalledTimes(2);
    expect(mocks.sendEmail.mock.calls[0]?.[0].to).toBe('sent@example.test');
    expect(mocks.sendEmail.mock.calls[1]?.[0].to).toBe('failed@example.test');
    expect(mocks.recipientUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'guest-2' },
        data: expect.objectContaining({ status: 'suppressed' }),
      }),
    );
    expect(result.status).toBe('completed');
    expect(result.summary).toMatchObject({ sent: 1, suppressed: 1, failed: 1 });
  });

  it('does not send or return QA and .invalid recipients from an older preview', async () => {
    const qaRecipient = {
      ...recipient('qa-user-recipient', 'qa@example.test'),
      source: 'signed_in',
      sourceIds: { guestSessionIds: [], userIds: ['qa-user'] },
      unsubscribeSessionId: null,
    };
    const invalidRecipient = recipient('invalid-recipient', 'observed@example.invalid');
    const initialRecipients = [
      recipient('guest-1', 'sent@example.test'),
      recipient('guest-2', 'withdrawn@example.test'),
      recipient('guest-3', 'failed@example.test'),
      qaRecipient,
      invalidRecipient,
    ];
    const finalRecipients = initialRecipients.map((item) => ({ ...item }));
    mocks.campaignFindUnique
      .mockReset()
      .mockResolvedValueOnce({
        id: campaignId,
        createdByUserId: 'admin-1',
        status: 'preview',
        recipients: initialRecipients,
      })
      .mockResolvedValueOnce({
        id: campaignId,
        status: 'completed',
        previewedAt: baseDate,
        reviewedAt: baseDate,
        completedAt: baseDate,
        recipients: finalRecipients,
      });
    mocks.guestFindMany.mockResolvedValue([
      guest('guest-1', 'sent@example.test'),
      guest('guest-2', 'withdrawn@example.test', true),
      guest('guest-3', 'failed@example.test'),
      guest('invalid-guest', 'observed@example.invalid'),
    ]);
    mocks.userFindMany.mockResolvedValue([
      { id: 'qa-user', email: 'qa@example.test' },
      { id: 'invalid-user', email: 'qa-user@example.invalid' },
    ]);
    mocks.qaFindMany.mockResolvedValue([{ userId: 'qa-user', email: 'qa@example.test' }]);
    mocks.sendEmail.mockReset();
    mocks.sendEmail
      .mockResolvedValueOnce({ id: 'provider-message-1' })
      .mockRejectedValueOnce(new Error('provider unavailable'));
    mocks.recipientUpdate.mockImplementation(async ({ where, data }) => {
      const item = finalRecipients.find((candidate) => candidate.id === where.id);
      if (item) Object.assign(item, data);
      return item;
    });

    const result = await sendReviewedProUpgradeCampaign({ campaignId, adminUserId: 'admin-1' });

    expect(mocks.sendEmail).toHaveBeenCalledTimes(2);
    expect(mocks.sendEmail.mock.calls.map(([input]) => input.to)).not.toContain('qa@example.test');
    expect(mocks.sendEmail.mock.calls.map(([input]) => input.to)).not.toContain(
      'observed@example.invalid',
    );
    expect(result.recipients.map((item) => item.email)).not.toContain('qa@example.test');
    expect(result.recipients.map((item) => item.email)).not.toContain('observed@example.invalid');
  });
});
