// @polsia:user-owned — unsubscribe persistence for deduplicated guest identities.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  updateMany: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({ prisma: { guestInvoiceSession: mocks } }));
vi.mock('@/lib/business/guest-invoice-follow-up', () => ({
  guestInvoiceUnsubscribeToken: vi.fn(() => 'session-1.token'),
}));
vi.mock('@/lib/business/guest-invoice-verification', () => ({
  hashGuestSecret: vi.fn((value: string) => value),
  normalizeGuestEmail: vi.fn((value: string) => value.trim().toLowerCase()),
}));

import { GET } from '@/app/api/guest-invoice/unsubscribe/route';

describe('guest invoice unsubscribe', () => {
  beforeEach(() => {
    mocks.findUnique.mockReset();
    mocks.updateMany.mockReset();
    mocks.findUnique.mockResolvedValue({
      id: 'session-1',
      email: ' Person@Example.Test ',
      accessTokenHash: 'hash',
      marketingOptedOutAt: null,
    });
    mocks.updateMany.mockResolvedValue({ count: 2 });
  });

  it('opts out every matching guest session so later deduplicated campaigns suppress the email', async () => {
    const response = await GET(
      new Request('https://paidquick.test/api/guest-invoice/unsubscribe?token=session-1.token'),
    );

    expect(response.status).toBe(200);
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { email: 'person@example.test', marketingOptedOutAt: null },
      data: { marketingOptedOutAt: expect.any(Date) },
    });
  });
});
