// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  consentUpsert: vi.fn(),
  sessionFindUnique: vi.fn(),
  sessionUpdateMany: vi.fn(),
  sendOwnerLeadAlert: vi.fn(),
  sendEmail: vi.fn(),
  ownerLeadAlertEmail: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    accountMarketingConsent: { upsert: mocks.consentUpsert },
    guestInvoiceSession: {
      findUnique: mocks.sessionFindUnique,
      updateMany: mocks.sessionUpdateMany,
    },
  },
}));
vi.mock('@/lib/business/owner-lead-alert', () => ({
  sendOwnerLeadAlert: mocks.sendOwnerLeadAlert,
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: mocks.sendEmail }));
vi.mock('@/lib/email/templates', () => ({
  ownerLeadAlertEmail: mocks.ownerLeadAlertEmail,
}));

import { recordAccountSignupConsentAndAlert } from '@/lib/business/account-marketing-consent';
import { sendGuestInvoiceOwnerAlert } from '@/lib/business/guest-invoice-owner-alert';

describe('PaidQuick consent and owner alerts', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.consentUpsert.mockResolvedValue({});
    mocks.sessionUpdateMany.mockResolvedValue({ count: 1 });
    mocks.sendOwnerLeadAlert.mockResolvedValue(undefined);
    mocks.sendEmail.mockResolvedValue({ id: 'owner-alert-1' });
    mocks.ownerLeadAlertEmail.mockReturnValue({
      subject: 'Owner alert',
      html: '<p>alert</p>',
      text: 'alert',
    });
  });

  it('stores checked and unchecked account consent and alerts only the owner workflow', async () => {
    const user = {
      id: 'account-1',
      email: 'account@example.test',
      createdAt: new Date('2026-10-19T10:00:00.000Z'),
    };

    await recordAccountSignupConsentAndAlert(
      user,
      new Headers({ 'x-paidquick-marketing-opt-in': 'true' }),
    );
    expect(mocks.consentUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          marketingOptIn: true,
          marketingOptedInAt: expect.any(Date),
        }),
      }),
    );
    expect(mocks.sendOwnerLeadAlert).toHaveBeenCalledWith(
      expect.objectContaining({ email: user.email, status: 'account', marketingOptIn: true }),
    );

    mocks.consentUpsert.mockClear();
    await recordAccountSignupConsentAndAlert(
      user,
      new Headers({ 'x-paidquick-marketing-opt-in': 'false' }),
    );
    expect(mocks.consentUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({ marketingOptIn: false, marketingOptedInAt: null }),
      }),
    );
  });

  it('claims a verified guest alert once and preserves unsubscribe state', async () => {
    mocks.sessionFindUnique.mockResolvedValue({
      id: 'guest-1',
      email: 'guest@example.test',
      verifiedAt: new Date('2026-10-19T11:00:00.000Z'),
      marketingOptIn: true,
      marketingOptedOutAt: new Date('2026-10-19T12:00:00.000Z'),
      ownerAlertSentAt: null,
    });

    await sendGuestInvoiceOwnerAlert('guest-1');
    expect(mocks.sessionUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'guest-1', ownerAlertSentAt: null } }),
    );
    expect(mocks.sendOwnerLeadAlert).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'guest',
        marketingOptIn: true,
        marketingOptedOutAt: expect.any(Date),
      }),
    );
  });
});
