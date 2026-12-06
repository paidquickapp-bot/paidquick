// @polsia:user-owned — hosted-invoice delivery safety and success coverage.
// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  findFirst: vi.fn(),
  findSavedClients: vi.fn(),
  findSavedClient: vi.fn(),
  update: vi.fn(),
  getFinancials: vi.fn(),
  ensurePortal: vi.fn(),
  preflightPdf: vi.fn(),
  sendEmail: vi.fn(),
  invoiceEmail: vi.fn(),
  recordProductEvent: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/pro-trial-usage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/business/pro-trial-usage')>()),
  // No trial in these scenarios: sending is never limited by the Pro trial.
  reserveTrialUsage: vi.fn(async (_userId: string, kind: 'send' | 'reminder') => ({
    trialId: null,
    kind,
    reserved: false,
  })),
  releaseTrialUsage: vi.fn(async () => undefined),
}));
vi.mock('@/lib/db', () => ({
  prisma: {
    hostedInvoice: {
      findUnique: mocks.findUnique,
      findFirst: mocks.findFirst,
      update: mocks.update,
    },
    savedClient: { findFirst: mocks.findSavedClient, findMany: mocks.findSavedClients },
  },
}));
vi.mock('@/lib/business/canonical-url', () => ({
  CANONICAL_ORIGIN: 'https://paidquick.test',
  canonicalUrl: (path: string) => `https://paidquick.test${path}`,
  hostedInvoicePath: (token: string, suffix?: string) =>
    `/invoice/${token}${suffix ? `/${suffix}` : ''}`,
}));
vi.mock('@/lib/business/client-portal', () => ({ ensureClientPortal: mocks.ensurePortal }));
vi.mock('@/lib/business/hosted-invoice-financials', () => ({
  getHostedInvoiceFinancials: mocks.getFinancials,
}));
vi.mock('@/lib/business/invoice', () => ({
  storedInvoiceBusinessName: () => 'PaidQuick Studio',
}));
vi.mock('@/lib/business/invoice-pdf-delivery', () => ({
  preflightInvoicePdf: mocks.preflightPdf,
}));
vi.mock('@/lib/business/product-events', () => ({
  recordInvoiceCreatedEvent: vi.fn(),
  recordProductEvent: mocks.recordProductEvent,
}));
vi.mock('@/lib/email/delivery', () => ({ sendAcceptedEmail: mocks.sendEmail }));
vi.mock('@/lib/email/templates', () => ({ invoiceEmail: mocks.invoiceEmail }));
vi.mock('@/lib/pdf/schema', () => ({
  documentSpecSchema: { safeParse: () => ({ success: true, data: {} }) },
}));

import {
  assertInvoicePaymentInstructionsResolved,
  sendHostedInvoice,
  UnresolvedInvoicePaymentInstructionsError,
} from '@/lib/business/hosted-invoice-delivery';

const invoice = {
  id: 'invoice-1',
  userId: 'user-1',
  senderName: 'PaidQuick Studio',
  clientName: 'Client Co.',
  clientEmail: 'client@example.test',
  savedClientId: null,
  invoiceNumber: 'INV-004',
  token: 'invoice-token',
  documentSpec: {},
  sourceDraft: null,
  sentAt: null,
  paymentRequestCents: null,
  paymentRequestKind: null,
  lateFeeEnabled: false,
  lateFeeDays: 7,
};

function financials(notes: string, instructions: Record<string, string | null>) {
  return {
    baseDocument: { notes },
    document: { meta: [{ label: 'Issue date', value: '2026-10-19' }] },
    payments: { instructions, methods: [], summary: { paidCents: 0 } },
    totalCents: 10000,
    paymentAmountCents: 10000,
    paymentRequest: null,
    currency: 'USD',
  };
}

describe('hosted invoice delivery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findUnique.mockResolvedValue(invoice);
    mocks.findFirst.mockResolvedValue(invoice);
    mocks.findSavedClient.mockResolvedValue(null);
    mocks.findSavedClients.mockResolvedValue([]);
    mocks.update.mockResolvedValue({ ...invoice, sentAt: new Date('2026-10-19T12:00:00.000Z') });
    mocks.ensurePortal.mockResolvedValue({
      portalUrl: 'https://paidquick.test/portal/portal-token',
    });
    mocks.preflightPdf.mockResolvedValue(undefined);
    mocks.sendEmail.mockResolvedValue({ id: 'email-1' });
    mocks.invoiceEmail.mockReturnValue({
      subject: 'Invoice INV-004',
      html: '<p>Invoice</p>',
      text: 'Invoice',
    });
    mocks.recordProductEvent.mockResolvedValue(undefined);
  });

  it('blocks unresolved payment placeholders before portal creation, email, or sent state', async () => {
    mocks.getFinancials.mockResolvedValue(
      financials('Pay using @your-venmo-username and [number].', {
        venmo: '@your-venmo-username',
        cashApp: null,
      }),
    );

    await expect(sendHostedInvoice({ invoiceId: invoice.id })).rejects.toMatchObject({
      name: 'UnresolvedInvoicePaymentInstructionsError',
      placeholders: ['@your-venmo-username', '[number]'],
    });

    expect(mocks.ensurePortal).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.preflightPdf).not.toHaveBeenCalled();
  });

  it('sends a resolved invoice and preserves hosted URL, portal URL, and sent timestamp', async () => {
    mocks.getFinancials.mockResolvedValue(
      financials('Pay using $wallis35 and include INV-004.', {
        cashApp: '$wallis35',
        venmo: null,
      }),
    );

    const result = await sendHostedInvoice({ invoiceId: invoice.id });

    expect(result.hostedUrl).toBe('https://paidquick.test/invoice/invoice-token');
    expect(result.portalUrl).toBe('https://paidquick.test/portal/portal-token');
    expect(result.sentAt).toBeInstanceOf(Date);
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: invoice.id }, data: { sentAt: expect.any(Date) } }),
    );
    expect(mocks.ensurePortal.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.sendEmail.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
  });

  it('uses the current saved client email for an older hosted invoice after confirmation', async () => {
    mocks.findSavedClients.mockResolvedValue([
      {
        id: 'saved-client-1',
        name: 'Client Co.',
        company: null,
        email: 'william@investwisepartners.com',
      },
    ]);
    mocks.getFinancials.mockResolvedValue(
      financials('Pay using $wallis35 and include INV-004.', {
        cashApp: '$wallis35',
        venmo: null,
      }),
    );

    await sendHostedInvoice({
      invoiceId: invoice.id,
      userId: invoice.userId,
      confirmedRecipient: 'william@investwisepartners.com',
    });

    expect(mocks.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'william@investwisepartners.com' }),
    );
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: invoice.id },
        data: { clientEmail: 'william@investwisepartners.com', savedClientId: 'saved-client-1' },
      }),
    );
  });

  it('does not mark a draft invoice sent when email delivery fails', async () => {
    mocks.getFinancials.mockResolvedValue(
      financials('Pay using $wallis35 and include INV-004.', {
        cashApp: '$wallis35',
        venmo: null,
      }),
    );
    mocks.sendEmail.mockRejectedValue(new Error('Synthetic delivery failure'));

    await expect(
      sendHostedInvoice({ invoiceId: invoice.id, userId: invoice.userId }),
    ).rejects.toThrow('Synthetic delivery failure');

    expect(mocks.update).not.toHaveBeenCalled();
  });

  it('reports the actionable placeholder warning used by the API boundary', () => {
    expect(() =>
      assertInvoicePaymentInstructionsResolved({ notes: 'Send to your-email@example.com.' }),
    ).toThrow(UnresolvedInvoicePaymentInstructionsError);
  });
});
