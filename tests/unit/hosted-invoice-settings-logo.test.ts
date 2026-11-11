// @vitest-environment node
// The logo saved in Settings shows on invoice links and PDFs that were created without one.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  brandingFindUnique: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: { invoiceBrandingSettings: { findUnique: mocks.brandingFindUnique } },
}));
vi.mock('@/lib/business/invoice-payment-data', () => ({
  getInvoicePaymentData: vi.fn(async (_id: string, totalCents: number) => ({
    methods: [],
    summary: { paidCents: 0, remainingCents: totalCents },
    instructions: {},
    report: null,
  })),
}));
vi.mock('@/lib/business/invoice-payment-document', () => ({
  buildInvoicePaymentDocument: (document: unknown) => document,
}));

import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';

const SETTINGS_LOGO = 'data:image/png;base64,iVBORw0KGgo=';
const INVOICE_LOGO = 'data:image/png;base64,AAAAAAAA';

function invoice(documentExtras: Record<string, unknown> = {}) {
  return {
    id: 'inv_1',
    userId: 'owner_1',
    senderName: 'Rivera Painting',
    invoiceNumber: 'INV-001',
    sourceDraft: {},
    sentAt: null,
    documentSpec: {
      title: 'INVOICE',
      meta: [{ label: 'Issue date', value: '2026-11-10' }],
      lineItems: [{ description: 'Paint', quantity: 1, unitAmountCents: 10000 }],
      totalCents: 10000,
      ...documentExtras,
    },
  };
}

describe('Settings logo on hosted invoices', () => {
  beforeEach(() => mocks.brandingFindUnique.mockReset());

  it('adds the Settings logo when the invoice has none', async () => {
    mocks.brandingFindUnique.mockResolvedValue({ logoDataUrl: SETTINGS_LOGO });
    const result = await getHostedInvoiceFinancials(invoice());
    expect(result.baseDocument.logoDataUrl).toBe(SETTINGS_LOGO);
    expect(result.document).toMatchObject({ logoDataUrl: SETTINGS_LOGO });
    expect(mocks.brandingFindUnique).toHaveBeenCalledWith({
      where: { userId: 'owner_1' },
      select: { logoDataUrl: true },
    });
  });

  it('keeps the logo an invoice was created with', async () => {
    mocks.brandingFindUnique.mockResolvedValue({ logoDataUrl: SETTINGS_LOGO });
    const result = await getHostedInvoiceFinancials(invoice({ logoDataUrl: INVOICE_LOGO }));
    expect(result.baseDocument.logoDataUrl).toBe(INVOICE_LOGO);
    expect(mocks.brandingFindUnique).not.toHaveBeenCalled();
  });

  it('shows no logo when none is saved, and never fails on a lookup error', async () => {
    mocks.brandingFindUnique.mockResolvedValueOnce(null);
    expect((await getHostedInvoiceFinancials(invoice())).baseDocument.logoDataUrl).toBeUndefined();
    mocks.brandingFindUnique.mockRejectedValueOnce(new Error('db down'));
    expect((await getHostedInvoiceFinancials(invoice())).baseDocument.logoDataUrl).toBeUndefined();
  });
});
