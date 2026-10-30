import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createPurchase: vi.fn(),
  findPurchase: vi.fn(),
  findProTrial: vi.fn(),
  findUniqueOrThrow: vi.fn(),
  updatePurchase: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    proHolidayAnnualPurchase: {
      create: mocks.createPurchase,
      findUnique: mocks.findPurchase,
      findUniqueOrThrow: mocks.findUniqueOrThrow,
      updateMany: mocks.updatePurchase,
    },
    proTrial: { findUnique: mocks.findProTrial },
  },
}));

import { grantHolidayAnnualPurchase } from '@/lib/business/pro-holiday-purchase';

describe('Holiday annual payment fulfillment', () => {
  beforeEach(() => {
    mocks.createPurchase.mockReset();
    mocks.findPurchase.mockReset();
    mocks.findProTrial.mockReset().mockResolvedValue(null);
    mocks.findUniqueOrThrow.mockReset();
    mocks.updatePurchase.mockReset();
  });

  it('creates an idempotent $39 purchase record with a year from payment time', async () => {
    const paidAt = new Date('2026-10-27T08:15:00.000Z');
    mocks.findPurchase.mockResolvedValue(null);
    mocks.createPurchase.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'purchase-1',
      paymentEventId: null,
      ...data,
    }));

    const purchase = await grantHolidayAnnualPurchase({
      userId: 'user-1',
      checkoutSessionId: 'cs_paidquick_1',
      paidAt,
      paymentEventId: 42,
    });

    expect(purchase).toMatchObject({
      userId: 'user-1',
      checkoutSessionId: 'cs_paidquick_1',
      paymentEventId: 42,
      paidAt,
      accessStartsAt: paidAt,
      accessEndsAt: new Date('2027-10-27T08:15:00.000Z'),
    });
    expect(mocks.createPurchase).toHaveBeenCalledOnce();
  });

  it('starts a payment made during trial at the original trial end', async () => {
    const paidAt = new Date('2026-10-27T08:15:00.000Z');
    const trial = {
      startedAt: new Date('2026-10-20T08:15:00.000Z'),
      endsAt: new Date('2026-10-30T08:15:00.000Z'),
    };
    mocks.findPurchase.mockResolvedValue(null);
    mocks.findProTrial.mockResolvedValue(trial);
    mocks.createPurchase.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'purchase-1',
      paymentEventId: null,
      ...data,
    }));

    const purchase = await grantHolidayAnnualPurchase({
      userId: 'user-1',
      checkoutSessionId: 'cs_paidquick_2',
      paidAt,
    });

    expect(purchase.accessStartsAt).toEqual(trial.endsAt);
    expect(purchase.accessEndsAt).toEqual(new Date('2027-10-30T08:15:00.000Z'));
  });

  it('returns an existing checkout purchase without creating a second entitlement', async () => {
    const existing = { id: 'purchase-1', checkoutSessionId: 'cs_paidquick_3' };
    mocks.findPurchase.mockResolvedValueOnce(existing);

    await expect(
      grantHolidayAnnualPurchase({
        userId: 'user-1',
        checkoutSessionId: 'cs_paidquick_3',
        paidAt: new Date('2026-10-27T08:15:00.000Z'),
      }),
    ).resolves.toBe(existing);
    expect(mocks.createPurchase).not.toHaveBeenCalled();
  });
});
