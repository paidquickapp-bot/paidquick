// @polsia:user-owned — email proxy acceptance boundary coverage.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { sendEmail } = vi.hoisted(() => ({ sendEmail: vi.fn() }));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/email/send', () => ({ sendEmail }));

import { sendAcceptedEmail } from '@/lib/email/delivery';

describe('sendAcceptedEmail', () => {
  beforeEach(() => sendEmail.mockReset());

  it('returns the provider message when the proxy stores it', async () => {
    sendEmail.mockResolvedValue({ id: 'email-1' });

    await expect(
      sendAcceptedEmail({ to: 'wwallace66@gmail.com', subject: 'Synthetic', html: '<p>Test</p>' }),
    ).resolves.toEqual({ id: 'email-1' });
  });

  it('fails closed when the proxy suppresses the recipient', async () => {
    sendEmail.mockResolvedValue({ id: '' });

    await expect(
      sendAcceptedEmail({ to: 'wwallace66@gmail.com', subject: 'Synthetic', html: '<p>Test</p>' }),
    ).rejects.toThrow('did not accept');
  });
});
