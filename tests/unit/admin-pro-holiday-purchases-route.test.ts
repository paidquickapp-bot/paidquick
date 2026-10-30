// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findPurchases: vi.fn(),
  findUsers: vi.fn(),
  getSession: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock('@/lib/db', () => ({
  prisma: {
    proHolidayAnnualPurchase: { findMany: mocks.findPurchases },
    user: { findMany: mocks.findUsers },
  },
}));

import { GET } from '@/app/api/admin/pro-holiday-purchases/route';

describe('admin Holiday purchase report', () => {
  beforeEach(() => {
    mocks.findPurchases.mockReset();
    mocks.findUsers.mockReset();
    mocks.getSession.mockReset();
  });

  it('requires an admin session before reading purchase records', async () => {
    mocks.getSession.mockResolvedValueOnce(null).mockResolvedValueOnce({
      user: { id: 'member-1', role: 'user' },
    });

    expect((await GET()).status).toBe(401);
    expect((await GET()).status).toBe(403);
    expect(mocks.findPurchases).not.toHaveBeenCalled();
  });

  it('reports the exact offer label and one-time payment classification', async () => {
    mocks.getSession.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });
    mocks.findPurchases.mockResolvedValue([
      {
        id: 'purchase-1',
        userId: 'buyer-1',
        offerLabel: 'Holiday annual (one-time)',
        paymentType: 'one_time',
        amountCents: 3900,
        paidAt: new Date('2026-10-27T08:15:00.000Z'),
        accessEndsAt: new Date('2027-10-27T08:15:00.000Z'),
        checkoutSessionId: 'cs_paidquick_1',
      },
    ]);
    mocks.findUsers.mockResolvedValue([{ id: 'buyer-1', email: 'buyer@example.test' }]);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      items: [
        {
          id: 'purchase-1',
          email: 'buyer@example.test',
          offerLabel: 'Holiday annual (one-time)',
          paymentType: 'one_time',
          amountCents: 3900,
          paidAt: '2026-10-27T08:15:00.000Z',
          accessEndsAt: '2027-10-27T08:15:00.000Z',
          checkoutSessionId: 'cs_paidquick_1',
        },
      ],
    });
  });
});
