// @polsia:user-owned — external payment balance boundary coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  createOfflinePayment: vi.fn(),
  findInvoice: vi.fn(),
  recordInvoicePaidEvent: vi.fn(),
  requireProAccess: vi.fn(),
  pro: true,
  documentTotalCents: 10050,
}));

const transaction = {
  invoiceOfflinePayment: {
    create: routeMocks.createOfflinePayment,
    findMany: vi.fn(),
  },
  invoicePayment: { findMany: vi.fn() },
  invoicePaymentReport: { findMany: vi.fn() },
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
vi.mock('@/lib/business/pro-access', () => ({
  requireAccountAccess: async (request: Request) => ({
    user: await routeMocks.requireProAccess(request),
    pro: routeMocks.pro,
  }),
}));
vi.mock('@/lib/business/product-events', () => ({
  recordInvoicePaidEvent: routeMocks.recordInvoicePaidEvent,
}));
vi.mock('@/lib/pdf/schema', () => ({
  documentSpecSchema: {
    extend: vi.fn(() => ({})),
    safeParse: vi.fn(() => ({
      success: true,
      data: { title: 'Invoice', totalCents: routeMocks.documentTotalCents, meta: [] },
    })),
  },
}));

import { POST } from '@/app/api/invoices/[id]/payments/offline/route';

const user = { id: 'account-1' };
const invoice = {
  id: 'invoice-1',
  userId: user.id,
  documentSpec: {},
  sentAt: null,
  firstViewedAt: null,
  lateFeeEnabled: false,
  lateFeeDays: 7,
};

function request(amountCents: number) {
  return new Request('https://paidquick.test/api/invoices/invoice-1/payments/offline', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ amountCents, method: 'cash', mode: 'partial' }),
  });
}

describe('external payment balance boundary', () => {
  beforeEach(() => {
    routeMocks.documentTotalCents = 10050;
    routeMocks.pro = true;
    routeMocks.createOfflinePayment.mockReset();
    routeMocks.findInvoice.mockReset();
    routeMocks.recordInvoicePaidEvent.mockReset();
    routeMocks.requireProAccess.mockReset();
    transaction.invoiceOfflinePayment.create.mockReset();
    transaction.invoiceOfflinePayment.findMany.mockReset();
    transaction.invoicePayment.findMany.mockReset();
    transaction.invoicePaymentReport.findMany.mockReset();

    routeMocks.requireProAccess.mockResolvedValue(user);
    routeMocks.findInvoice.mockResolvedValue(invoice);
    routeMocks.recordInvoicePaidEvent.mockResolvedValue(undefined);
    transaction.invoicePayment.findMany.mockResolvedValue([
      { amountCents: 10000, status: 'succeeded' },
    ]);
    transaction.invoiceOfflinePayment.findMany.mockResolvedValue([]);
    transaction.invoicePaymentReport.findMany.mockResolvedValue([]);
    transaction.invoiceOfflinePayment.create.mockResolvedValue({
      id: 'offline-1',
      amountCents: 50,
      method: 'cash',
      note: null,
      paidAt: new Date('2026-10-19T00:00:00.000Z'),
    });
  });

  it('records an exact 50-cent remaining balance', async () => {
    const response = await POST(request(50), { params: Promise.resolve({ id: invoice.id }) });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ amountCents: 50, status: 'paid' });
    expect(transaction.invoiceOfflinePayment.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ amountCents: 50, method: 'cash' }),
    });
  });

  it('rejects an amount above the recomputed balance without creating a payment', async () => {
    const response = await POST(request(51), { params: Promise.resolve({ id: invoice.id }) });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: 'Payment cannot be greater than the available balance.',
    });
    expect(transaction.invoiceOfflinePayment.create).not.toHaveBeenCalled();
  });

  it('records a manual payment while keeping the same reported amount unconfirmed', async () => {
    routeMocks.documentTotalCents = 100000;
    transaction.invoicePayment.findMany.mockResolvedValue([]);
    transaction.invoicePaymentReport.findMany.mockResolvedValue([
      { reportedAmountCents: 25000, status: 'reported' },
    ]);
    transaction.invoiceOfflinePayment.create.mockResolvedValue({
      id: 'offline-250',
      amountCents: 25000,
      method: 'cash',
      note: null,
      paidAt: new Date('2026-10-21T00:00:00.000Z'),
    });

    const response = await POST(request(25000), { params: Promise.resolve({ id: invoice.id }) });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      amountCents: 25000,
      status: 'payment-reported',
      summary: {
        paidCents: 25000,
        remainingCents: 75000,
        reportedCents: 25000,
        status: 'reported',
      },
    });
  });

  it('free account: a partial payment is Pro, so it is refused without creating a payment', async () => {
    routeMocks.pro = false;
    const response = await POST(request(25), { params: Promise.resolve({ id: 'invoice-1' }) });
    expect(response.status).toBe(403);
    expect(transaction.invoiceOfflinePayment.create).not.toHaveBeenCalled();
  });
});
