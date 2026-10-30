// @polsia:user-owned — verified and unverified hosted-invoice payment coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  applyPaymentSuccess: vi.fn(),
  findFirst: vi.fn(),
  findUnique: vi.fn(),
  getHostedInvoiceFinancials: vi.fn(),
  verifyCheckoutSession: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    hostedInvoice: { findUnique: routeMocks.findUnique },
    invoicePayment: { findFirst: routeMocks.findFirst },
  },
}));
vi.mock('@/lib/business/hosted-invoice-financials', () => ({
  getHostedInvoiceFinancials: routeMocks.getHostedInvoiceFinancials,
}));
vi.mock('@/lib/business/invoice-payment-reconciliation', () => ({
  applyPaymentSuccess: routeMocks.applyPaymentSuccess,
}));
vi.mock('@/lib/stripe-billing/client', () => ({
  verifyCheckoutSession: routeMocks.verifyCheckoutSession,
}));

import { POST } from '@/app/api/invoices/[id]/payments/verify/route';

const summary = {
  totalCents: 10000,
  paidCents: 0,
  remainingCents: 10000,
  pendingCents: 10000,
  reportedCents: 0,
  status: 'pending' as const,
};
const invoice = { id: 'invoice-1', token: 'public-invoice-token' };
const payment = { id: 'payment-1', status: 'pending' };

function request() {
  return new Request('https://paidquick.test/api/invoices/public-invoice-token/payments/verify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sessionId: 'checkout-session-1' }),
  });
}

describe('hosted invoice payment verification boundary', () => {
  beforeEach(() => {
    routeMocks.applyPaymentSuccess.mockReset();
    routeMocks.findFirst.mockReset();
    routeMocks.findUnique.mockReset();
    routeMocks.getHostedInvoiceFinancials.mockReset();
    routeMocks.verifyCheckoutSession.mockReset();

    routeMocks.findUnique.mockResolvedValue(invoice);
    routeMocks.findFirst.mockResolvedValue(payment);
    routeMocks.getHostedInvoiceFinancials.mockResolvedValue({ payments: { summary } });
    routeMocks.applyPaymentSuccess.mockResolvedValue({
      paymentId: payment.id,
      status: 'succeeded',
    });
  });

  it('keeps an unverified return pending and does not cross the settled-payment boundary', async () => {
    routeMocks.verifyCheckoutSession.mockResolvedValue({ verified: false });

    const response = await POST(request(), {
      params: Promise.resolve({ id: invoice.token }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: 'pending', paymentId: payment.id });
    expect(routeMocks.applyPaymentSuccess).not.toHaveBeenCalled();
  });

  it('delegates a verified return to ledger settlement before returning succeeded', async () => {
    routeMocks.verifyCheckoutSession.mockResolvedValue({
      verified: true,
      payment: { gross_amount_usd: 100 },
    });

    const response = await POST(request(), {
      params: Promise.resolve({ id: invoice.token }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: 'succeeded', paymentId: payment.id });
    expect(routeMocks.applyPaymentSuccess).toHaveBeenCalledWith({
      sessionId: 'checkout-session-1',
      grossAmountUsd: 100,
    });
  });
});
