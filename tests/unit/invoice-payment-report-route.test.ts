// @polsia:user-owned — duplicate hosted-invoice payment report coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  findInvoice: vi.fn(),
  getHostedInvoiceFinancials: vi.fn(),
  ownerPro: true,
}));

const transaction = {
  invoicePayment: { findMany: vi.fn() },
  invoiceOfflinePayment: { findMany: vi.fn() },
  invoicePaymentReport: { findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn() },
  user: { findUnique: vi.fn() },
};

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    $transaction: vi.fn(async (callback: (value: typeof transaction) => Promise<unknown>) =>
      callback(transaction),
    ),
    hostedInvoice: { findUnique: routeMocks.findInvoice },
    invoicePaymentReport: { updateMany: vi.fn() },
  },
}));
vi.mock('@/lib/business/canonical-url', () => ({ canonicalUrl: (path: string) => path }));
vi.mock('@/lib/business/pro-access', () => ({
  ownerHasProAccess: async () => routeMocks.ownerPro,
}));
vi.mock('@/lib/business/hosted-invoice-financials', () => ({
  getHostedInvoiceFinancials: routeMocks.getHostedInvoiceFinancials,
  requestedPaymentAmount: (_request: unknown, remaining: number) => remaining,
}));
vi.mock('@/lib/business/invoice-currency', () => ({ getInvoiceCurrency: () => 'USD' }));
vi.mock('@/lib/business/invoice-status', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/business/invoice-status')>();
  return { ...actual };
});
vi.mock('@/lib/business/payment-links', () => ({ paymentMethodLabel: () => 'Bank transfer' }));
vi.mock('@/lib/email/delivery', () => ({ sendAcceptedEmail: vi.fn() }));
vi.mock('@/lib/email/templates', () => ({ paymentReportedEmail: vi.fn() }));
vi.mock('@/lib/pdf/schema', () => ({
  documentSpecSchema: {
    safeParse: vi.fn(() => ({
      success: true,
      data: {
        title: 'Invoice',
        totalCents: 100000,
        meta: [{ label: 'Due date', value: '2026-11-01' }],
      },
    })),
  },
}));

import { POST } from '@/app/api/invoices/[id]/payments/report/route';

const invoice = {
  id: 'invoice-1',
  token: 'test-token',
  userId: 'owner-1',
  senderName: 'Test owner',
  clientName: 'Test client',
  clientEmail: 'william.wallace4@icloud.com',
  invoiceNumber: 'INV-EST-20261021',
  documentSpec: {},
  sourceDraft: {},
  sentAt: new Date('2026-10-20T00:00:00.000Z'),
  firstViewedAt: new Date('2026-10-20T00:00:00.000Z'),
};
const report = {
  id: 'report-1',
  invoiceId: invoice.id,
  reportedAmountCents: 25000,
  method: 'bankTransfer',
  note: null,
  status: 'reported',
  reportedAt: new Date('2026-10-21T12:00:00.000Z'),
  confirmedAt: null,
  notificationSentAt: new Date('2026-10-21T12:01:00.000Z'),
  notificationLastError: null,
  ownerEmail: 'William.wallace4@icloud.com',
};
const confirmedReport = {
  ...report,
  status: 'confirmed',
  confirmedAt: new Date('2026-10-21T13:00:00.000Z'),
};
const summary = {
  totalCents: 100000,
  paidCents: 25000,
  remainingCents: 75000,
  pendingCents: 0,
  reportedCents: 0,
  status: 'partial' as const,
};

function request() {
  return new Request('https://paidquick.test/api/invoices/test-token/payments/report', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ amountCents: 25000, method: 'bankTransfer' }),
  });
}

function financialReport(value: typeof report | typeof confirmedReport) {
  return {
    id: value.id,
    invoiceId: value.invoiceId,
    reportedAmountCents: value.reportedAmountCents,
    method: value.method,
    note: value.note,
    status: value.status,
    reportedAt: value.reportedAt.toISOString(),
    confirmedAt: value.confirmedAt?.toISOString() ?? null,
  };
}

describe('hosted-invoice duplicate payment reports', () => {
  beforeEach(() => {
    routeMocks.ownerPro = true;
    routeMocks.findInvoice.mockReset();
    routeMocks.getHostedInvoiceFinancials.mockReset();
    transaction.invoicePayment.findMany.mockReset();
    transaction.invoiceOfflinePayment.findMany.mockReset();
    transaction.invoicePaymentReport.findFirst.mockReset();
    transaction.invoicePaymentReport.findMany.mockReset();
    transaction.invoicePaymentReport.create.mockReset();
    transaction.user.findUnique.mockReset();
    routeMocks.findInvoice.mockResolvedValue(invoice);
    routeMocks.getHostedInvoiceFinancials.mockResolvedValue({
      totalCents: 100000,
      paymentRequest: null,
      currency: 'USD',
      payments: {
        summary,
        methods: [{ key: 'bankTransfer' }],
        report: financialReport(report),
      },
    });
    transaction.invoicePayment.findMany.mockResolvedValue([]);
    transaction.invoiceOfflinePayment.findMany.mockResolvedValue([]);
    transaction.invoicePaymentReport.findMany.mockResolvedValue([]);
  });

  it('refuses "I\'ve paid" reports on a free account\'s read-only invoice link', async () => {
    routeMocks.ownerPro = false;
    routeMocks.findInvoice.mockResolvedValue({ ...invoice, sourceDraft: { plan: 'free' } });

    const response = await POST(request(), { params: Promise.resolve({ id: invoice.token }) });

    expect(response.status).toBe(403);
    expect(transaction.invoicePaymentReport.create).not.toHaveBeenCalled();
  });

  it('returns the existing awaiting report instead of stacking a duplicate', async () => {
    transaction.invoicePaymentReport.findFirst.mockResolvedValue(report);

    const response = await POST(request(), { params: Promise.resolve({ id: invoice.token }) });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      report: { id: report.id, status: 'reported', reportedAmountCents: 25000 },
      summary: { paidCents: 25000, remainingCents: 75000 },
    });
    expect(transaction.invoicePaymentReport.create).not.toHaveBeenCalled();
  });

  it('does not create another report when the same amount is already confirmed', async () => {
    transaction.invoicePaymentReport.findFirst.mockResolvedValue(null);
    transaction.invoicePaymentReport.findMany.mockResolvedValue([confirmedReport]);
    routeMocks.getHostedInvoiceFinancials.mockResolvedValue({
      totalCents: 100000,
      paymentRequest: null,
      currency: 'USD',
      payments: {
        summary,
        methods: [{ key: 'bankTransfer' }],
        report: financialReport(confirmedReport),
      },
    });

    const response = await POST(request(), { params: Promise.resolve({ id: invoice.token }) });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      report: { id: confirmedReport.id, status: 'confirmed', reportedAmountCents: 25000 },
      summary: { paidCents: 25000, remainingCents: 75000, reportedCents: 0 },
    });
    expect(transaction.invoicePaymentReport.create).not.toHaveBeenCalled();
  });

  it('keeps "I\'ve paid" reports on invoices made with Pro, even if the owner has no Pro now', async () => {
    routeMocks.ownerPro = false;
    transaction.invoicePaymentReport.findFirst.mockResolvedValue(report);

    const response = await POST(request(), { params: Promise.resolve({ id: invoice.token }) });

    expect(response.status).toBe(200);
  });
});
