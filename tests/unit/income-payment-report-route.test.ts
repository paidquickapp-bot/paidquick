// @polsia:user-owned — confirmed-only invoice revenue reporting coverage.

// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  invoices: vi.fn(),
  onlinePayments: vi.fn(),
  offlinePayments: vi.fn(),
  reports: vi.fn(),
  settings: vi.fn(),
  expenses: vi.fn(),
  requireProAccess: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    hostedInvoice: { findMany: routeMocks.invoices },
    invoicePayment: { findMany: routeMocks.onlinePayments },
    invoiceOfflinePayment: { findMany: routeMocks.offlinePayments },
    invoicePaymentReport: { findMany: routeMocks.reports },
    incomeTaxSettings: { upsert: routeMocks.settings },
    expense: { findMany: routeMocks.expenses },
  },
}));
vi.mock('@/lib/business/pro-access', () => ({ requireProAccess: routeMocks.requireProAccess }));
vi.mock('@/lib/pdf/schema', () => ({
  documentSpecSchema: {
    safeParse: vi.fn(() => ({
      success: true,
      data: {
        title: 'Invoice',
        totalCents: 100000,
        meta: [
          { label: 'Issue date', value: '2026-10-01' },
          { label: 'Due date', value: '2026-10-31' },
        ],
      },
    })),
    parse: vi.fn((value: unknown) => value),
  },
}));

import { GET } from '@/app/api/income/route';

const user = { id: 'invoice-owner' };
const invoice = {
  id: 'invoice-1',
  invoiceNumber: 'INV-EST-20261021',
  clientName: 'Test client',
  documentSpec: {},
  sentAt: new Date('2026-10-01T00:00:00.000Z'),
  firstViewedAt: new Date('2026-10-02T00:00:00.000Z'),
  lateFeeEnabled: false,
  lateFeeDays: 7,
};

describe('income route reported-payment accounting', () => {
  beforeEach(() => {
    routeMocks.invoices.mockReset().mockResolvedValue([invoice]);
    routeMocks.onlinePayments.mockReset().mockResolvedValue([]);
    routeMocks.offlinePayments.mockReset().mockResolvedValue([
      {
        invoiceId: invoice.id,
        amountCents: 25000,
        paidAt: new Date('2026-10-21T00:00:00.000Z'),
      },
    ]);
    routeMocks.reports.mockReset().mockResolvedValue([
      {
        invoiceId: invoice.id,
        reportedAmountCents: 25000,
        status: 'reported',
        confirmedAt: null,
      },
    ]);
    routeMocks.settings.mockReset().mockResolvedValue({ ratePercent: 25 });
    routeMocks.expenses.mockReset().mockResolvedValue([]);
    routeMocks.requireProAccess.mockReset().mockResolvedValue(user);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('reports only confirmed manual payments as revenue and keeps the reported balance outstanding', async () => {
    // The report is relative to today; pin the clock to the month the sample payment was made.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-25T12:00:00.000Z'));
    const response = await GET(new Request('https://paidquick.test/api/income'));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      paidCents: 25000,
      outstandingCents: 75000,
      estimatedSetAsideCents: 6250,
      paidInvoices: [
        {
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          amountCents: 25000,
        },
      ],
    });
  });
});
