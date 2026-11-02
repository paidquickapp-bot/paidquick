// @polsia:user-owned — report-confirmation event boundary coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  calculateInvoiceSettlement: vi.fn(),
  findInvoice: vi.fn(),
  getHostedInvoiceFinancials: vi.fn(),
  recordInvoicePaidEvent: vi.fn(),
  requireProAccess: vi.fn(),
  validatePaymentAmount: vi.fn(),
}));

const transaction = {
  invoiceOfflinePayment: { findMany: vi.fn() },
  invoicePayment: { findMany: vi.fn() },
  invoicePaymentReport: { findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn() },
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
vi.mock('@/lib/business/invoice-payments', () => ({
  calculateInvoiceSettlement: routeMocks.calculateInvoiceSettlement,
  validatePaymentAmount: routeMocks.validatePaymentAmount,
}));
vi.mock('@/lib/business/invoice-status', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/business/invoice-status')>();
  return { ...actual, projectInvoiceStatus: vi.fn(() => 'paid') };
});
vi.mock('@/lib/business/product-events', () => ({
  recordInvoicePaidEvent: routeMocks.recordInvoicePaidEvent,
}));
vi.mock('@/lib/business/pro-access', () => ({ requireProAccess: routeMocks.requireProAccess }));
vi.mock('@/lib/pdf/schema', () => ({
  documentSpecSchema: { safeParse: vi.fn(() => ({ success: true, data: { meta: [] } })) },
}));

import { POST } from '@/app/api/invoices/[id]/payments/reports/[reportId]/confirm/route';

const user = { id: 'account-1' };
const invoice = { id: 'invoice-1', userId: user.id, documentSpec: {}, sentAt: null };
const summary = {
  totalCents: 10000,
  paidCents: 10000,
  remainingCents: 0,
  pendingCents: 0,
  reportedCents: 0,
  status: 'paid' as const,
};
const report = {
  id: 'report-1',
  invoiceId: invoice.id,
  reportedAmountCents: 10000,
  method: 'check' as const,
  note: null,
  status: 'reported',
  reportedAt: new Date('2026-10-14T12:00:00.000Z'),
  confirmedAt: null,
};
const confirmedReport = { ...report, status: 'confirmed', confirmedAt: new Date() };
const responseReport = {
  ...confirmedReport,
  reportedAt: report.reportedAt.toISOString(),
  confirmedAt: confirmedReport.confirmedAt.toISOString(),
};

function request() {
  return new Request(
    'https://paidquick.test/api/invoices/invoice-1/payments/reports/report-1/confirm',
    {
      method: 'POST',
    },
  );
}

describe('invoice payment report confirmation telemetry', () => {
  beforeEach(() => {
    routeMocks.calculateInvoiceSettlement.mockReset();
    routeMocks.findInvoice.mockReset();
    routeMocks.getHostedInvoiceFinancials.mockReset();
    routeMocks.recordInvoicePaidEvent.mockReset();
    routeMocks.requireProAccess.mockReset();
    routeMocks.validatePaymentAmount.mockReset();
    transaction.invoiceOfflinePayment.findMany.mockReset();
    transaction.invoicePayment.findMany.mockReset();
    transaction.invoicePaymentReport.findFirst.mockReset();
    transaction.invoicePaymentReport.findMany.mockReset();
    transaction.invoicePaymentReport.update.mockReset();

    routeMocks.requireProAccess.mockResolvedValue(user);
    routeMocks.findInvoice.mockResolvedValue(invoice);
    routeMocks.calculateInvoiceSettlement.mockReturnValue({ summary });
    routeMocks.validatePaymentAmount.mockReturnValue(null);
    routeMocks.recordInvoicePaidEvent.mockResolvedValue(undefined);
    routeMocks.getHostedInvoiceFinancials.mockResolvedValue({
      payments: { report: responseReport, summary },
    });
    transaction.invoicePaymentReport.findMany.mockResolvedValue([report]);
    transaction.invoicePayment.findMany.mockResolvedValue([]);
    transaction.invoiceOfflinePayment.findMany.mockResolvedValue([]);
  });

  it('records one event only after the report transaction confirms it', async () => {
    transaction.invoicePaymentReport.findFirst.mockResolvedValue(report);
    transaction.invoicePaymentReport.update.mockResolvedValue(confirmedReport);

    const response = await POST(request(), {
      params: Promise.resolve({ id: invoice.id, reportId: report.id }),
    });

    expect(response.status).toBe(200);
    expect(routeMocks.findInvoice).toHaveBeenCalledWith({
      where: { id: invoice.id, userId: user.id },
    });
    expect(routeMocks.recordInvoicePaidEvent).toHaveBeenCalledWith(
      user.id,
      `${invoice.id}:${report.id}`,
      invoice.id,
    );
    expect(transaction.invoicePaymentReport.update).toHaveBeenCalledWith({
      where: { id: report.id },
      data: expect.objectContaining({ status: 'confirmed', confirmedAt: expect.any(Date) }),
    });
  });

  it('does not emit telemetry for a repeated confirmation', async () => {
    transaction.invoicePaymentReport.findFirst.mockResolvedValue(confirmedReport);

    const response = await POST(request(), {
      params: Promise.resolve({ id: invoice.id, reportId: report.id }),
    });

    expect(response.status).toBe(200);
    expect(routeMocks.recordInvoicePaidEvent).not.toHaveBeenCalled();
    expect(transaction.invoicePaymentReport.update).not.toHaveBeenCalled();
  });

  it('does not allow a rejected report to be confirmed later', async () => {
    transaction.invoicePaymentReport.findFirst.mockResolvedValue({ ...report, status: 'rejected' });

    const response = await POST(request(), {
      params: Promise.resolve({ id: invoice.id, reportId: report.id }),
    });

    expect(response.status).toBe(409);
    expect(transaction.invoicePaymentReport.update).not.toHaveBeenCalled();
    expect(routeMocks.recordInvoicePaidEvent).not.toHaveBeenCalled();
  });
});
