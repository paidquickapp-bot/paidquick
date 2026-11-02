// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  sendEmail: vi.fn(),
  ownerLeadAlertEmail: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/email/send', () => ({ sendEmail: mocks.sendEmail }));
vi.mock('@/lib/email/templates', () => ({ ownerLeadAlertEmail: mocks.ownerLeadAlertEmail }));

import { sendOwnerLeadAlert } from '@/lib/business/owner-lead-alert';

describe('owner lead alert delivery', () => {
  beforeEach(() => {
    mocks.sendEmail.mockReset();
    mocks.ownerLeadAlertEmail.mockReset();
    mocks.sendEmail.mockResolvedValue({ id: 'owner-alert-1' });
    mocks.ownerLeadAlertEmail.mockReturnValue({
      subject: 'Owner alert',
      html: '<p>alert</p>',
      text: 'alert',
    });
  });

  it('sends only to the configured owner address', async () => {
    await sendOwnerLeadAlert({
      email: 'lead@example.test',
      occurredAt: new Date('2026-10-19T11:00:00.000Z'),
      status: 'guest',
      marketingOptIn: false,
      marketingOptedOutAt: null,
    });
    expect(mocks.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'william.wallace4@me.com' }),
    );
    expect(mocks.sendEmail).not.toHaveBeenCalledWith(
      expect.objectContaining({ to: 'lead@example.test' }),
    );
  });
});
