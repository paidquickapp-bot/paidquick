// @polsia:user-owned — settled invoice-payment event boundary coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const reconciliationMocks = vi.hoisted(() => ({
  aggregate: vi.fn(),
  ensureClientPortal: vi.fn(),
  findInvoice: vi.fn(),
  updateInvoice: vi.fn(),
  findPayment: vi.fn(),
  findSavedClients: vi.fn(),
  recordInvoicePaidEvent: vi.fn(),
  sendAcceptedEmail: vi.fn(),
  updatePayment: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    hostedInvoice: {
      findUnique: reconciliationMocks.findInvoice,
      update: reconciliationMocks.updateInvoice,
    },
    savedClient: { findMany: reconciliationMocks.findSavedClients },
    invoicePayment: {
      aggregate: reconciliationMocks.aggregate,
      findUnique: reconciliationMocks.findPayment,
      update: reconciliationMocks.updatePayment,
    },
  },
}));
vi.mock('@/lib/business/client-portal', () => ({
  ensureClientPortal: reconciliationMocks.ensureClientPortal,
}));
vi.mock('@/lib/business/invoice-late-fees', () => ({
  projectLateFee: vi.fn((input: { document: unknown }) => ({
    applied: false,
    document: input.document,
    lateFeeCents: 0,
    overdueDays: 0,
  })),
}));
vi.mock('@/lib/business/product-events', () => ({
  recordInvoicePaidEvent: reconciliationMocks.recordInvoicePaidEvent,
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: vi.fn() }));
vi.mock('@/lib/email/delivery', () => ({
  sendAcceptedEmail: reconciliationMocks.sendAcceptedEmail,
}));
vi.mock('@/lib/email/templates', () => ({
  paidReceiptEmail: vi.fn(),
  youGotPaidEmail: vi.fn(),
}));
vi.mock('@/lib/pdf/schema', () => ({
  documentSpecSchema: { parse: (value: unknown) => value },
}));
vi.mock('@/lib/stripe-billing/fulfillment', () => ({ processNewPaymentEvents: vi.fn() }));

import { applyPaymentSuccess } from '@/lib/business/invoice-payment-reconciliation';

const invoice = {
  id: 'invoice-1',
  userId: 'account-1',
  savedClientId: null,
  clientEmail: 'client@example.test',
  clientName: 'Client',
  senderName: 'PaidQuick',
  invoiceNumber: 'PQ-1001',
  token: 'invoice-token',
  documentSpec: { totalCents: 10000 },
  sentAt: null,
  lateFeeEnabled: false,
  lateFeeDays: 7,
};
const pendingPayment = {
  id: 'payment-1',
  invoiceId: invoice.id,
  userId: invoice.userId,
  ownerEmail: 'owner@example.test',
  clientEmail: invoice.clientEmail,
  amountCents: 10000,
  status: 'pending',
  clientReceiptSentAt: null,
  freelancerNotificationSentAt: null,
};
const settledPayment = {
  ...pendingPayment,
  status: 'succeeded',
  succeededAt: new Date('2026-10-14T12:00:00.000Z'),
  clientReceiptSentAt: new Date('2026-10-14T12:01:00.000Z'),
  freelancerNotificationSentAt: new Date('2026-10-14T12:02:00.000Z'),
};

describe('online invoice payment settlement telemetry', () => {
  beforeEach(() => {
    reconciliationMocks.aggregate.mockReset();
    reconciliationMocks.ensureClientPortal.mockReset();
    reconciliationMocks.findInvoice.mockReset();
    reconciliationMocks.updateInvoice.mockReset();
    reconciliationMocks.findPayment.mockReset();
    reconciliationMocks.findSavedClients.mockReset();
    reconciliationMocks.recordInvoicePaidEvent.mockReset();
    reconciliationMocks.sendAcceptedEmail.mockReset();
    reconciliationMocks.updatePayment.mockReset();

    reconciliationMocks.findInvoice.mockResolvedValue(invoice);
    reconciliationMocks.updateInvoice.mockResolvedValue({
      ...invoice,
      clientEmail: 'william@investwisepartners.com',
      savedClientId: 'saved-client-1',
    });
    reconciliationMocks.findSavedClients.mockResolvedValue([]);
    reconciliationMocks.aggregate.mockResolvedValue({ _sum: { amountCents: 0 } });
    reconciliationMocks.updatePayment.mockResolvedValue(settledPayment);
    reconciliationMocks.ensureClientPortal.mockResolvedValue({
      portalUrl: 'https://paidquick.test/portal',
    });
    reconciliationMocks.recordInvoicePaidEvent.mockResolvedValue(undefined);
    reconciliationMocks.sendAcceptedEmail.mockResolvedValue({ id: 'email-1' });
  });

  it('records after the ledger is settled and carries invoice/account identity', async () => {
    const sequence: string[] = [];
    reconciliationMocks.findPayment
      .mockResolvedValueOnce(pendingPayment)
      .mockImplementationOnce(async () => settledPayment);
    reconciliationMocks.updatePayment.mockImplementation(async () => {
      sequence.push('ledger');
      return settledPayment;
    });
    reconciliationMocks.recordInvoicePaidEvent.mockImplementation(async () => {
      sequence.push('event');
    });

    const result = await applyPaymentSuccess({
      sessionId: 'checkout-session-1',
      grossAmountUsd: 100,
    });

    expect(result).toEqual({ paymentId: pendingPayment.id, status: 'succeeded' });
    expect(sequence).toEqual(['ledger', 'event']);
    expect(reconciliationMocks.recordInvoicePaidEvent).toHaveBeenCalledWith(
      invoice.userId,
      pendingPayment.id,
      invoice.id,
    );
  });

  it('does not settle or record when the verified amount conflicts with the invoice balance', async () => {
    reconciliationMocks.findPayment.mockResolvedValueOnce(pendingPayment);

    await expect(
      applyPaymentSuccess({ sessionId: 'checkout-session-1', grossAmountUsd: 101 }),
    ).rejects.toThrow('does not fit the invoice balance');

    expect(reconciliationMocks.updatePayment).not.toHaveBeenCalled();
    expect(reconciliationMocks.recordInvoicePaidEvent).not.toHaveBeenCalled();
  });

  it('reconciles an already-settled payment through the same idempotent event boundary', async () => {
    reconciliationMocks.findPayment
      .mockResolvedValueOnce(settledPayment)
      .mockResolvedValueOnce(settledPayment);

    await expect(
      applyPaymentSuccess({ sessionId: 'checkout-session-1', grossAmountUsd: 100 }),
    ).resolves.toEqual({ paymentId: settledPayment.id, status: 'succeeded' });

    expect(reconciliationMocks.updatePayment).not.toHaveBeenCalled();
    expect(reconciliationMocks.recordInvoicePaidEvent).toHaveBeenCalledWith(
      invoice.userId,
      settledPayment.id,
      invoice.id,
    );
  });

  it('sends the customer payment receipt to the current saved client email', async () => {
    reconciliationMocks.findSavedClients.mockResolvedValue([
      {
        id: 'saved-client-1',
        name: 'Client',
        company: null,
        email: 'william@investwisepartners.com',
      },
    ]);
    reconciliationMocks.findPayment.mockResolvedValueOnce(pendingPayment).mockResolvedValueOnce({
      ...pendingPayment,
      status: 'succeeded',
      succeededAt: new Date('2026-10-14T12:00:00.000Z'),
      clientReceiptSentAt: null,
      freelancerNotificationSentAt: null,
    });

    await applyPaymentSuccess({ sessionId: 'checkout-session-1', grossAmountUsd: 100 });

    expect(reconciliationMocks.sendAcceptedEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'william@investwisepartners.com' }),
    );
    expect(reconciliationMocks.updatePayment).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: pendingPayment.id },
        data: { clientReceiptSentAt: expect.any(Date), notificationLastError: null },
      }),
    );
  });
});
