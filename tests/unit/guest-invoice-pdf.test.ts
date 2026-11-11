// @polsia:user-owned — guest invoice PDF integrity and content coverage.
// @vitest-environment node
import { inflateSync } from 'node:zlib';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it, vi } from 'vitest';
import { localizeDocumentSpec } from '@/lib/business/document-language';
import {
  GuestInvoicePdfContentError,
  renderGuestInvoicePdf,
  validateGuestInvoicePdf,
  validateGuestInvoicePdfContent,
} from '@/lib/business/guest-invoice-pdf';
import type { DocumentSpec } from '@/lib/pdf/schema';

vi.mock('server-only', () => ({}));

function extractPdfText(bytes: Uint8Array): string {
  const source = Buffer.from(bytes).toString('latin1');
  const text: string[] = [];
  for (const match of source.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    const compressed = Buffer.from(match[1] ?? '', 'latin1');
    let content: string;
    try {
      content = inflateSync(compressed).toString('latin1');
    } catch {
      continue;
    }
    for (const [, encoded] of content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)) {
      text.push(Buffer.from(encoded ?? '', 'hex').toString('latin1'));
    }
  }
  return text.join(' ');
}

const invoice: DocumentSpec = {
  title: 'Invoice INV-20261021',
  meta: [
    { label: 'Invoice number', value: 'INV-20261021' },
    { label: 'Client', value: 'Limit Test Client 1' },
  ],
  lineItems: [{ description: 'Free limit test', quantity: 1, unitAmountCents: 1000 }],
  totalCents: 1000,
};

describe('guest invoice PDF integrity', () => {
  it('renders the synthetic third free invoice with its saved details and total', async () => {
    const bytes = await renderGuestInvoicePdf(invoice);
    const parsed = await PDFDocument.load(bytes);
    const text = extractPdfText(bytes);

    expect(bytes.byteLength).toBeGreaterThan(0);
    expect(parsed.getPageCount()).toBeGreaterThan(0);
    expect(text).toContain('INV-20261021');
    expect(text).toContain('Limit Test Client 1');
    expect(text).toContain('Free limit test');
    expect(text.match(/\$10\.00/g)).toHaveLength(3);
    expect(text).toContain('Total');
  });

  it('rejects empty and malformed PDF renderer output', async () => {
    await expect(validateGuestInvoicePdf(new Uint8Array())).rejects.toThrow('invalid document');

    await expect(validateGuestInvoicePdf(Buffer.from('%PDF-'))).rejects.toThrow();
  });

  it('rejects invoice documents that could produce a blank or unidentified guest PDF', () => {
    expect(() => validateGuestInvoicePdfContent(invoice)).not.toThrow();
    expect(() => validateGuestInvoicePdfContent({ ...invoice, lineItems: [] })).toThrow(
      GuestInvoicePdfContentError,
    );
    expect(() => validateGuestInvoicePdfContent({ ...invoice, totalCents: undefined })).toThrow(
      GuestInvoicePdfContentError,
    );
    expect(() =>
      validateGuestInvoicePdfContent({
        ...invoice,
        meta: [{ label: 'Client', value: 'Limit Test Client 1' }],
      }),
    ).toThrow(GuestInvoicePdfContentError);
  });

  it('accepts a Spanish invoice (localized "Número de factura" label)', () => {
    const spanish = localizeDocumentSpec(invoice, 'es', 'invoice');
    expect(spanish.meta?.some((row) => row.label === 'Número de factura')).toBe(true);
    expect(() => validateGuestInvoicePdfContent(spanish)).not.toThrow();
    expect(() =>
      validateGuestInvoicePdfContent({
        ...invoice,
        meta: [{ label: 'Numero de factura', value: 'INV-001' }],
      }),
    ).not.toThrow();
    expect(() =>
      validateGuestInvoicePdfContent({
        ...invoice,
        meta: [{ label: 'Número de factura', value: '  ' }],
      }),
    ).toThrow(GuestInvoicePdfContentError);
  });
});
