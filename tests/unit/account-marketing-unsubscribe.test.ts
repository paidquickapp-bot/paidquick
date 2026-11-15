// @polsia:user-owned — account unsubscribe token + route.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  userFindUnique: vi.fn(),
  consentUpsert: vi.fn(),
  guestUpdateMany: vi.fn(),
}));

vi.mock('server-only', () => ({}));
process.env.BETTER_AUTH_SECRET = 'test-secret';
vi.mock('@/lib/db', () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    accountMarketingConsent: { upsert: mocks.consentUpsert },
    guestInvoiceSession: { updateMany: mocks.guestUpdateMany },
  },
}));

import { GET } from '@/app/api/account-marketing/unsubscribe/route';
import {
  accountMarketingUnsubscribeToken,
  verifyAccountMarketingUnsubscribeToken,
} from '@/lib/business/account-marketing-unsubscribe';

describe('account marketing unsubscribe', () => {
  beforeEach(() => {
    mocks.userFindUnique
      .mockReset()
      .mockResolvedValue({ id: 'user-1', email: ' Person@Example.Test ' });
    mocks.consentUpsert.mockReset().mockResolvedValue({});
    mocks.guestUpdateMany.mockReset().mockResolvedValue({ count: 1 });
  });

  it('verifies only genuine tokens', () => {
    const token = accountMarketingUnsubscribeToken('user-1');
    expect(verifyAccountMarketingUnsubscribeToken(token)).toBe('user-1');
    expect(verifyAccountMarketingUnsubscribeToken(`user-2.${token.split('.')[1]}`)).toBeNull();
    expect(verifyAccountMarketingUnsubscribeToken('user-1.forged')).toBeNull();
    expect(verifyAccountMarketingUnsubscribeToken(token, 'other-secret')).toBeNull();
  });

  it('opts the account and matching guest sessions out', async () => {
    const token = accountMarketingUnsubscribeToken('user-1');
    const response = await GET(
      new Request(
        `https://paidquick.test/api/account-marketing/unsubscribe?token=${encodeURIComponent(token)}`,
      ),
    );
    expect(response.status).toBe(200);
    expect(mocks.consentUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-1' },
        update: expect.objectContaining({
          marketingOptIn: false,
          marketingOptedOutAt: expect.any(Date),
        }),
      }),
    );
    expect(mocks.guestUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { email: 'person@example.test', marketingOptedOutAt: null },
      }),
    );
  });

  it('rejects a forged token without changing anything', async () => {
    const response = await GET(
      new Request('https://paidquick.test/api/account-marketing/unsubscribe?token=user-1.forged'),
    );
    expect(response.status).toBe(404);
    expect(mocks.consentUpsert).not.toHaveBeenCalled();
  });
});
