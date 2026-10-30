// @polsia:user-owned — synthetic payment projection coverage for reminder balances.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  onlinePayments: vi.fn(),
  offlinePayments: vi.fn(),
  instructions: vi.fn(),
  reports: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    invoicePayment: { findMany: mocks.onlinePayments },
    invoiceOfflinePayment: { findMany: mocks.offlinePayments },
    invoicePaymentInstructions: { findUnique: mocks.instructions },
    invoicePaymentReport: { findMany: mocks.reports },
  },
}));
vi.mock('@/lib/business/payment-links', () => ({
  buildPaymentMethodOptions: vi.fn(() => []),
}));

import { getInvoicePaymentData } from '@/lib/business/invoice-payment-data';

describe('invoice payment projection for reminder balances', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.onlinePayments.mockResolvedValue([
      { amountCents: 2000, status: 'succeeded' },
      { amountCents: 1300, status: 'pending' },
      { amountCents: 500, status: 'failed' },
    ]);
    mocks.offlinePayments.mockResolvedValue([{ amountCents: 500 }]);
    mocks.instructions.mockResolvedValue(null);
    mocks.reports.mockResolvedValue([
      {
        id: 'confirmed-report',
        reportedAmountCents: 500,
        status: 'confirmed',
        reportedAt: new Date('2027-01-10T12:00:00Z'),
        confirmedAt: new Date('2027-01-11T12:00:00Z'),
      },
      {
        id: 'unconfirmed-report',
        reportedAmountCents: 4000,
        status: 'reported',
        reportedAt: new Date('2027-01-12T12:00:00Z'),
        confirmedAt: null,
      },
    ]);
  });

  it('keeps a requested deposit out of paid totals and the remaining balance', async () => {
    mocks.onlinePayments.mockResolvedValue([]);
    mocks.offlinePayments.mockResolvedValue([]);
    mocks.reports.mockResolvedValue([]);

    const result = await getInvoicePaymentData(
      'synthetic-invoice',
      100000,
      { kind: 'deposit', amountCents: 25000 },
      'USD',
      'INV-SAMPLE-1',
    );

    expect(result.summary).toMatchObject({
      totalCents: 100000,
      paidCents: 0,
      remainingCents: 100000,
      reportedCents: 0,
    });
  });

  it('includes confirmed offline payments but leaves rejected reports out of the ledger', async () => {
    mocks.onlinePayments.mockResolvedValue([]);
    mocks.offlinePayments.mockResolvedValue([{ amountCents: 25000 }]);
    mocks.reports.mockResolvedValue([
      {
        id: 'rejected-report',
        reportedAmountCents: 25000,
        method: 'bankTransfer',
        note: null,
        status: 'rejected',
        reportedAt: new Date('2027-01-10T12:00:00Z'),
        confirmedAt: null,
      },
    ]);

    const result = await getInvoicePaymentData('synthetic-invoice', 100000, null, 'USD');

    expect(result.summary).toMatchObject({
      paidCents: 25000,
      remainingCents: 75000,
      reportedCents: 0,
    });
    expect(result.report?.status).toBe('rejected');
  });

  it('subtracts succeeded, offline, and confirmed payments but ignores pending and reported amounts', async () => {
    const result = await getInvoicePaymentData('synthetic-invoice', 10000, null, 'USD');

    expect(result.summary).toMatchObject({
      paidCents: 3000,
      remainingCents: 7000,
      pendingCents: 1300,
      reportedCents: 4000,
    });
  });
});
