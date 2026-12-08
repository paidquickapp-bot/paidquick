import { describe, expect, it } from 'vitest';
import {
  hostedInvoiceCreateRequestSchema,
  hostedInvoiceErrorSchema,
  hostedInvoicePublicResponseSchema,
  hostedInvoiceSendResponseSchema,
} from '@/lib/contracts/hosted-invoice';

const draft = {
  businessName: 'North Star Studio',
  businessContact: 'owner@example.com',
  businessAddress: 'Austin, TX',
  clientName: 'Acme Co.',
  clientContact: 'billing@example.com',
  clientAddress: 'Dallas, TX',
  invoiceNumber: 'INV-1042',
  issueDate: '2026-10-04',
  dueDate: '2026-10-18',
  taxRate: '8.25',
  notes: 'Thank you.',
  lineItems: [{ id: 'one', description: 'Brand strategy', quantity: '2', rate: '125.00' }],
};

const documentSpec = {
  title: 'INVOICE',
  invoiceAccentColor: '#5B4BDB',
  logoDataUrl: 'data:image/png;base64,SGVsbG8=',
  hidePaidQuickFooter: true,
  meta: [
    { label: 'Issue date', value: '2026-10-04' },
    { label: 'Due date', value: '2026-10-18' },
  ],
  lineItems: [{ description: 'Brand strategy', quantity: 2, unitAmountCents: 12500 }],
  totalCents: 27062,
  notes: 'Subtotal: $250.00',
};

describe('hosted invoice contracts', () => {
  it('accepts valid create, public, and send payloads', () => {
    expect(
      hostedInvoiceCreateRequestSchema.parse({
        draft,
        template: 'classic',
        clientEmail: 'client@example.com',
      }).clientEmail,
    ).toBe('client@example.com');
    expect(
      hostedInvoicePublicResponseSchema.parse({
        id: 'invoice-id',
        language: 'en',
        hostedUrl: 'https://www.paidquickapp.com/invoice/token',
        qr: {
          value: 'https://www.paidquickapp.com/invoice/token',
          label: 'Scan to open this invoice and choose a payment option.',
        },
        fileName: 'paidquick-invoice-INV-1042.pdf',
        senderName: 'Ada',
        clientName: 'Acme Co.',
        invoiceNumber: 'INV-1042',
        issueDate: '2026-10-04',
        dueDate: '2026-10-18',
        totalCents: 27062,
        lateFeeCents: 0,
        status: 'sent',
        estimateDepositPaidCents: null,
        documentSpec,
        payments: {
          summary: {
            totalCents: 27062,
            paidCents: 0,
            remainingCents: 27062,
            pendingCents: 0,
            reportedCents: 0,
            status: 'unpaid',
          },
          methods: [],
          report: null,
        },
      }).invoiceNumber,
    ).toBe('INV-1042');
    const parsed = hostedInvoicePublicResponseSchema.parse({
      id: 'invoice-id',
      language: 'en',
      hostedUrl: 'https://www.paidquickapp.com/invoice/token',
      qr: {
        value: 'https://www.paidquickapp.com/invoice/token',
        label: 'Scan to open this invoice and choose a payment option.',
      },
      fileName: 'paidquick-invoice-INV-1042.pdf',
      senderName: 'Ada',
      clientName: 'Acme Co.',
      invoiceNumber: 'INV-1042',
      issueDate: '2026-10-04',
      dueDate: '2026-10-18',
      totalCents: 27062,
      lateFeeCents: 0,
      status: 'sent',
      estimateDepositPaidCents: null,
      documentSpec,
      payments: {
        summary: {
          totalCents: 27062,
          paidCents: 0,
          remainingCents: 27062,
          pendingCents: 0,
          reportedCents: 0,
          status: 'unpaid',
        },
        methods: [],
        report: null,
      },
    });
    expect(parsed.documentSpec.invoiceAccentColor).toBe('#5B4BDB');
    expect(parsed.documentSpec.logoDataUrl).toBe(documentSpec.logoDataUrl);
    expect(parsed.documentSpec.hidePaidQuickFooter).toBe(true);
    expect(
      hostedInvoicePublicResponseSchema.safeParse({
        ...parsed,
        documentSpec: { ...documentSpec, invoiceAccentColor: 'red' },
      }).success,
    ).toBe(false);
    expect(
      hostedInvoiceSendResponseSchema.parse({
        id: 'invoice-id',
        hostedUrl: 'https://www.paidquickapp.com/invoice/token',
        clientEmail: 'client@example.com',
        invoiceNumber: 'INV-1042',
        sentAt: '2026-10-07T12:00:00.000Z',
        portalUrl: 'https://www.paidquickapp.com/portal/portal-token',
      }).sentAt,
    ).toBe('2026-10-07T12:00:00.000Z');
  });

  it('rejects an invalid client email and malformed document data', () => {
    expect(
      hostedInvoiceCreateRequestSchema.safeParse({
        draft,
        template: 'classic',
        clientEmail: 'not-an-email',
      }).success,
    ).toBe(false);
    expect(
      hostedInvoicePublicResponseSchema.safeParse({
        id: 'invoice-id',
        hostedUrl: 'https://www.paidquickapp.com/invoice/token',
        fileName: 'invoice.pdf',
        senderName: 'Ada',
        clientName: 'Acme Co.',
        invoiceNumber: 'INV-1042',
        issueDate: '2026-10-04',
        dueDate: '2026-10-18',
        totalCents: 27062,
        lateFeeCents: 0,
        status: 'draft',
        documentSpec: { title: '' },
        payments: {
          summary: {
            totalCents: 27062,
            paidCents: 0,
            remainingCents: 27062,
            pendingCents: 0,
            reportedCents: 0,
            status: 'unpaid',
          },
          methods: [],
          report: null,
        },
      }).success,
    ).toBe(false);
  });

  it('keeps JSON error responses narrow and parseable', () => {
    expect(hostedInvoiceErrorSchema.parse({ error: 'Hosted invoice not found.' })).toEqual({
      error: 'Hosted invoice not found.',
    });
  });
});
