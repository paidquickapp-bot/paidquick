// @polsia:user-owned — designed invoice/estimate PDF templates and layout block coverage.
// @vitest-environment node
import { inflateSync } from 'node:zlib';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it, vi } from 'vitest';
import { localizeDocumentSpec } from '@/lib/business/document-language';
import { buildEstimateDocument } from '@/lib/business/estimate';
import { parseGuestInvoiceDownload } from '@/lib/business/guest-invoice-download';
import { buildInvoiceDocument, type InvoiceDraft } from '@/lib/business/invoice';
import { INVOICE_TEMPLATE_IDS, readableTextOn } from '@/lib/business/invoice-templates';
import {
  formatLayoutDate,
  readInvoiceLayout,
  restrictFreeInvoiceLayout,
  splitPaymentInstructions,
  withLayoutFinancials,
} from '@/lib/pdf/invoice-layout';
import { renderInvoicePdf } from '@/lib/pdf/invoice-renderer';

vi.mock('server-only', () => ({}));

function extractPdfText(bytes: Uint8Array): string {
  const source = Buffer.from(bytes).toString('latin1');
  const text: string[] = [];
  for (const match of source.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let content: string;
    try {
      content = inflateSync(Buffer.from(match[1] ?? '', 'latin1')).toString('latin1');
    } catch {
      continue;
    }
    for (const [, encoded] of content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)) {
      text.push(Buffer.from(encoded ?? '', 'hex').toString('latin1'));
    }
  }
  return text.join(' ');
}

const draft: InvoiceDraft = {
  businessName: 'Green Lawn Care LLC',
  businessContact: 'hello@greenlawncare.com',
  businessAddress: 'Jacksonville, FL',
  clientName: 'Maria Lopez',
  clientContact: 'maria@example.com',
  clientAddress: '',
  invoiceNumber: 'INV-1042',
  issueDate: '2026-10-30',
  dueDate: '2026-11-14',
  taxRate: '7',
  notes:
    'Thanks for your business.\nPayment method: Venmo\nSend payment directly to: @GreenLawnJax\nInclude invoice INV-1042 in the payment note.',
  lineItems: [
    { id: 'a', description: 'Weekly mowing', quantity: '4', rate: '45.00' },
    { id: 'b', description: 'Hedge trimming', quantity: '1', rate: '120.00' },
  ],
};

describe('invoice layout block', () => {
  it('is populated by buildInvoiceDocument with structured totals and payment instructions', () => {
    const { documentSpec } = buildInvoiceDocument(draft, 'bold', null, {
      currency: 'USD',
      discount: '',
      logoDataUrl: null,
      accentColor: '#5b3e96',
    });
    const layout = readInvoiceLayout(documentSpec);
    expect(layout).toMatchObject({
      kind: 'invoice',
      template: 'bold',
      accentColor: '#5B3E96',
      number: 'INV-1042',
      subtotalCents: 30_000,
      taxRatePercent: 7,
      taxCents: 2_100,
      totalCents: 32_100,
      balanceDueCents: 32_100,
      notes: 'Thanks for your business.',
      paymentInstructions: [
        {
          label: 'Venmo',
          value: '@GreenLawnJax',
          detail: 'Include invoice INV-1042 in the payment note.',
        },
      ],
    });
    // Legacy fields stay intact for older consumers.
    expect(documentSpec.meta).toContainEqual({ label: 'Invoice number', value: 'INV-1042' });
    expect(documentSpec.notes).toContain('Tax: 7%');
  });

  it('marks estimates and keeps the requested deposit', () => {
    const estimate = buildEstimateDocument(draft, 'modern', { depositCents: 5000 });
    expect(readInvoiceLayout(estimate.documentSpec)).toMatchObject({
      kind: 'estimate',
      depositCents: 5000,
    });
  });

  it('forces free documents to the Classic template without logo or accent', () => {
    const logo = `data:image/png;base64,${'A'.repeat(16)}`;
    const { documentSpec } = buildInvoiceDocument(draft, 'contractor', {
      invoiceAccentColor: '#123456',
      logoDataUrl: logo,
      hidePaidQuickFooter: true,
    });
    const free = restrictFreeInvoiceLayout(documentSpec);
    expect(free.layout?.template).toBe('classic');
    expect(free.layout?.logoDataUrl).toBeUndefined();
    expect(free.layout?.accentColor).toBeUndefined();
    expect(free.logoDataUrl).toBeUndefined();

    const parsed = parseGuestInvoiceDownload(documentSpec);
    expect(parsed.ok && parsed.document.layout?.template).toBe('classic');
    expect(parsed.ok && parsed.document.footer).toContain('Made with PaidQuick');
  });

  it('splits payment blocks out of free-text notes', () => {
    expect(
      splitPaymentInstructions(
        'See you soon.\n\nPayment method: Zelle\nSend payment directly to: pay@example.com',
      ),
    ).toEqual({
      notes: 'See you soon.',
      instructions: [{ label: 'Zelle', value: 'pay@example.com' }],
    });
  });

  it('updates balance, late fees and account payment methods for hosted invoices', () => {
    const { documentSpec } = buildInvoiceDocument(draft, 'classic');
    const updated = withLayoutFinancials(documentSpec, {
      totalCents: 33_705,
      lateFee: { label: 'Late fee (5%, 9 days overdue)', amountCents: 1_605 },
      amountPaidCents: 10_000,
      balanceDueCents: 23_705,
      paymentMethods: [{ label: 'Venmo', value: '@GreenLawnJax' }],
    });
    expect(updated.layout).toMatchObject({
      totalCents: 33_705,
      amountPaidCents: 10_000,
      balanceDueCents: 23_705,
      adjustments: [{ label: 'Late fee (5%, 9 days overdue)', amountCents: 1_605 }],
    });
    expect(updated.layout?.paymentInstructions).toHaveLength(1);
  });

  it('formats dates for English and Spanish documents', () => {
    expect(formatLayoutDate('2026-10-30', 'en')).toBe('Oct 30, 2026');
    expect(formatLayoutDate('2026-10-30', 'es')).toBe('30 oct 2026');
    expect(formatLayoutDate('soon', 'en')).toBe('soon');
  });

  it('picks readable text colors for accent fills', () => {
    expect(readableTextOn('#1F3A5F')).toBe('#FFFFFF');
    expect(readableTextOn('#F59E0B')).toBe('#111827');
  });
});

describe('designed invoice PDF renderer', () => {
  it.each(INVOICE_TEMPLATE_IDS)(
    'renders the %s template with totals and footer',
    async (template) => {
      const { documentSpec } = buildInvoiceDocument(draft, template);
      const bytes = await renderInvoicePdf(documentSpec);
      const parsed = await PDFDocument.load(bytes);
      const text = extractPdfText(bytes);
      expect(parsed.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
      expect(text).toContain('INV-1042');
      expect(text).toContain('Maria Lopez');
      expect(text).toContain('Weekly mowing');
      expect(text).toContain('$321.00');
      expect(text).toContain('BALANCE DUE');
      expect(text).toContain('HOW TO PAY');
      expect(text).toContain('@GreenLawnJax');
      expect(text).toContain('Oct 30, 2026');
      expect(text).toContain('Page 1 of 1');
      expect(text).toContain('Made with PaidQuick');
    },
  );

  it('renders Spanish copy', async () => {
    const { documentSpec } = buildInvoiceDocument(draft, 'bold');
    const text = extractPdfText(
      await renderInvoicePdf(localizeDocumentSpec(documentSpec, 'es', 'invoice')),
    );
    expect(text).toContain('FACTURA');
    expect(text).toContain('SALDO PENDIENTE');
    expect(text).toContain('30 oct 2026');
    expect(text).toContain('Neto a 15 d');
  });

  it('paginates long invoices and repeats the table header', async () => {
    const longDraft = {
      ...draft,
      lineItems: Array.from({ length: 45 }, (_, index) => ({
        id: `l${index}`,
        description: `Visit ${index + 1}`,
        quantity: '1',
        rate: '45',
      })),
    };
    const bytes = await renderInvoicePdf(buildInvoiceDocument(longDraft, 'modern').documentSpec);
    const parsed = await PDFDocument.load(bytes);
    const text = extractPdfText(bytes);
    expect(parsed.getPageCount()).toBeGreaterThan(1);
    expect(text).toContain(`Page 2 of ${parsed.getPageCount()}`);
    expect(text.match(/DESCRIPTION/g)?.length).toBeGreaterThan(1);
    expect(text).toContain('Visit 45');
  });

  it('switches to the bundled Noto Sans JP fonts for non-Latin text', async () => {
    const { documentSpec } = buildInvoiceDocument({ ...draft, clientName: '山田 花子' }, 'minimal');
    const bytes = await renderInvoicePdf(documentSpec);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
    // The complete Noto Sans JP TrueType fonts are embedded (several MB) instead of Helvetica.
    expect(bytes.byteLength).toBeGreaterThan(1_000_000);
  });

  it('falls back to the generic renderer for snapshots without a layout block', async () => {
    const bytes = await renderInvoicePdf({
      title: 'INVOICE',
      lineItems: [{ description: 'Legacy line', quantity: 1, unitAmountCents: 1000 }],
      totalCents: 1000,
    });
    const parsed = await PDFDocument.load(bytes);
    expect(parsed.getPage(0).getSize().width).toBeCloseTo(595.28);
    expect(extractPdfText(bytes)).toContain('Legacy line');
  });
});
