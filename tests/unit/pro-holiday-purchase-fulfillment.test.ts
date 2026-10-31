import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createPurchase: vi.fn(),
  findPurchase: vi.fn(),
  findProTrial: vi.fn(),
  findUniqueOrThrow: vi.fn(),
  updatePurchase: vi.fn(),
  deleteReminders: vi.fn(),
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
    proHolidayAnnualAccessReminder: { deleteMany: mocks.deleteReminders },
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
    mocks.deleteReminders.mockReset().mockResolvedValue({ count: 0 });
  });

  it('creates an idempotent $39 purchase record with a year from payment time', async () => {
    const paidAt = new Date('2026-10-27T08:15:00.000Z');
    mocks.findPurchase.mockResolvedValue(null);
    mocks.createPurchase.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        id: 'purchase-1',
        paymentEventId: null,
        ...data,
      }),
    );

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
    mocks.createPurchase.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        id: 'purchase-1',
        paymentEventId: null,
        ...data,
      }),
    );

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

  describe('buying another prepaid year', () => {
    const existing = {
      id: 'purchase-1',
      userId: 'user-1',
      checkoutSessionId: 'cs_year_one',
      paymentEventId: 7,
      paidAt: new Date('2026-10-27T08:15:00.000Z'),
      accessStartsAt: new Date('2026-10-27T08:15:00.000Z'),
      accessEndsAt: new Date('2027-10-27T08:15:00.000Z'),
    };

    it('extends the existing row from the current end date when renewed early', async () => {
      const paidAt = new Date('2027-10-10T12:00:00.000Z');
      mocks.findPurchase.mockResolvedValueOnce(null).mockResolvedValueOnce(existing);
      mocks.updatePurchase.mockResolvedValue({ count: 1 });
      mocks.findUniqueOrThrow.mockResolvedValue({ ...existing, checkoutSessionId: 'cs_year_two' });

      await grantHolidayAnnualPurchase({
        userId: 'user-1',
        checkoutSessionId: 'cs_year_two',
        paidAt,
        paymentEventId: 99,
      });

      expect(mocks.createPurchase).not.toHaveBeenCalled();
      expect(mocks.updatePurchase).toHaveBeenCalledWith({
        where: { id: 'purchase-1', checkoutSessionId: 'cs_year_one' },
        data: expect.objectContaining({
          checkoutSessionId: 'cs_year_two',
          paymentEventId: 99,
          offerLabel: 'PaidQuick Pro — 1 year prepaid',
          amountCents: 3900,
          paidAt,
          accessStartsAt: existing.accessStartsAt,
          accessEndsAt: new Date('2028-10-27T08:15:00.000Z'),
        }),
      });
      expect(mocks.deleteReminders).toHaveBeenCalledWith({ where: { purchaseId: 'purchase-1' } });
    });

    it('starts a new year at payment time when the previous year has already ended', async () => {
      const paidAt = new Date('2028-01-05T09:00:00.000Z');
      mocks.findPurchase.mockResolvedValueOnce(null).mockResolvedValueOnce(existing);
      mocks.updatePurchase.mockResolvedValue({ count: 1 });
      mocks.findUniqueOrThrow.mockResolvedValue(existing);

      await grantHolidayAnnualPurchase({
        userId: 'user-1',
        checkoutSessionId: 'cs_year_two',
        paidAt,
      });

      expect(mocks.updatePurchase).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            accessStartsAt: paidAt,
            accessEndsAt: new Date('2029-01-05T09:00:00.000Z'),
          }),
        }),
      );
    });

    it('does not extend access for an older or out-of-window checkout session', async () => {
      for (const paidAt of [
        new Date('2026-10-01T00:00:00.000Z'),
        new Date('2027-06-01T00:00:00.000Z'),
      ]) {
        mocks.findPurchase.mockResolvedValueOnce(null).mockResolvedValueOnce(existing);
        await expect(
          grantHolidayAnnualPurchase({ userId: 'user-1', checkoutSessionId: 'cs_other', paidAt }),
        ).resolves.toBe(existing);
      }
      expect(mocks.updatePurchase).not.toHaveBeenCalled();
      expect(mocks.deleteReminders).not.toHaveBeenCalled();
    });
  });
});
