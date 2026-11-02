// @polsia:user-owned — invoice-owner payment-report rejection coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  findInvoice: vi.fn(),
  getHostedInvoiceFinancials: vi.fn(),
  requireProAccess: vi.fn(),
}));

const transaction = {
  invoicePaymentReport: { findFirst: vi.fn(), update: vi.fn() },
};

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    $transaction: vi.fn(async (callback: (value: typeof transaction) => Promise<unknown>) =>
      callback(transaction),
    ),
    hostedInvoice: { findFirst: routeMocks.findInvoice },
  },
}));
vi.mock('@/lib/business/hosted-invoice-financials', () => ({
  getHostedInvoiceFinancials: routeMocks.getHostedInvoiceFinancials,
}));
vi.mock('@/lib/business/pro-access', () => ({ requireProAccess: routeMocks.requireProAccess }));
vi.mock('@/lib/pdf/schema', () => ({
  documentSpecSchema: { safeParse: vi.fn(() => ({ success: true, data: { meta: [] } })) },
}));

import { POST } from '@/app/api/invoices/[id]/payments/reports/[reportId]/reject/route';

const user = { id: 'invoice-owner' };
const invoice = { id: 'invoice-1', userId: user.id, documentSpec: {}, sentAt: null };
const summary = {
  totalCents: 100000,
  paidCents: 25000,
  remainingCents: 75000,
  pendingCents: 0,
  reportedCents: 0,
  status: 'partial' as const,
};
const reported = {
  id: 'report-1',
  invoiceId: invoice.id,
  reportedAmountCents: 25000,
  method: 'bankTransfer' as const,
  note: null,
  status: 'reported',
  reportedAt: new Date('2026-10-21T12:00:00.000Z'),
  confirmedAt: null,
};
const rejected = {
  ...reported,
  status: 'rejected',
  reportedAt: reported.reportedAt.toISOString(),
  confirmedAt: null,
};

function request() {
  return new Request(
    'https://paidquick.test/api/invoices/invoice-1/payments/reports/report-1/reject',
    { method: 'POST' },
  );
}

describe('invoice payment report rejection', () => {
  beforeEach(() => {
    routeMocks.findInvoice.mockReset();
    routeMocks.getHostedInvoiceFinancials.mockReset();
    routeMocks.requireProAccess.mockReset();
    transaction.invoicePaymentReport.findFirst.mockReset();
    transaction.invoicePaymentReport.update.mockReset();
    routeMocks.requireProAccess.mockResolvedValue(user);
    routeMocks.findInvoice.mockResolvedValue(invoice);
    routeMocks.getHostedInvoiceFinancials.mockResolvedValue({
      payments: { report: rejected, summary },
    });
    transaction.invoicePaymentReport.findFirst.mockResolvedValue(reported);
    transaction.invoicePaymentReport.update.mockResolvedValue(undefined);
  });

  it('rejects a reported payment for the invoice owner and leaves paid totals unchanged', async () => {
    const response = await POST(request(), {
      params: Promise.resolve({ id: invoice.id, reportId: reported.id }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      report: { status: 'rejected', reportedAmountCents: 25000 },
      summary: { paidCents: 25000, remainingCents: 75000, reportedCents: 0 },
    });
    expect(routeMocks.findInvoice).toHaveBeenCalledWith({
      where: { id: invoice.id, userId: user.id },
    });
    expect(transaction.invoicePaymentReport.update).toHaveBeenCalledWith({
      where: { id: reported.id },
      data: { status: 'rejected' },
    });
  });

  it('does not let a non-owner reach report review', async () => {
    routeMocks.findInvoice.mockResolvedValue(null);

    const response = await POST(request(), {
      params: Promise.resolve({ id: invoice.id, reportId: reported.id }),
    });

    expect(response.status).toBe(404);
    expect(transaction.invoicePaymentReport.update).not.toHaveBeenCalled();
  });

  it('does not reject a report that has already been confirmed', async () => {
    transaction.invoicePaymentReport.findFirst.mockResolvedValue({
      ...reported,
      status: 'confirmed',
    });

    const response = await POST(request(), {
      params: Promise.resolve({ id: invoice.id, reportId: reported.id }),
    });

    expect(response.status).toBe(409);
    expect(transaction.invoicePaymentReport.update).not.toHaveBeenCalled();
  });

  it('treats a repeated rejection as an idempotent review', async () => {
    transaction.invoicePaymentReport.findFirst.mockResolvedValue({
      ...reported,
      status: 'rejected',
    });

    const response = await POST(request(), {
      params: Promise.resolve({ id: invoice.id, reportId: reported.id }),
    });

    expect(response.status).toBe(200);
    expect(transaction.invoicePaymentReport.update).not.toHaveBeenCalled();
  });
});
