// @polsia:user-owned — validate generated guest invoice PDFs before delivery.
import 'server-only';

import { PDFDocument } from 'pdf-lib';
import { restrictFreeInvoiceLayout } from '@/lib/pdf/invoice-layout';
import { renderInvoicePdf } from '@/lib/pdf/invoice-renderer';
import type { DocumentSpec } from '@/lib/pdf/schema';

export class GuestInvoicePdfContentError extends Error {
  constructor() {
    super(
      'This invoice needs an invoice number, at least one line item, and a total before PDF delivery.',
    );
    this.name = 'GuestInvoicePdfContentError';
  }
}

// The editor localizes the document before sending it, so a Spanish invoice arrives with
// "Número de factura" instead of "Invoice number". Accept every language's label (accents
// optional) or Spanish free downloads are rejected.
const DOCUMENT_NUMBER_LABELS: ReadonlySet<string> = new Set([
  'invoice number',
  'estimate number',
  'numero de factura',
  'numero de cotizacion',
]);

function normalizeMetaLabel(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function validateGuestInvoicePdfContent(document: DocumentSpec): void {
  const hasInvoiceNumber = document.meta?.some(
    (row) =>
      DOCUMENT_NUMBER_LABELS.has(normalizeMetaLabel(row.label)) && row.value.trim().length > 0,
  );
  const hasLineItems =
    Boolean(document.lineItems?.length) &&
    document.lineItems?.every((item) => item.description.trim().length > 0);

  if (!hasInvoiceNumber || !hasLineItems || typeof document.totalCents !== 'number') {
    throw new GuestInvoicePdfContentError();
  }
}

export async function validateGuestInvoicePdf(bytes: Uint8Array): Promise<Uint8Array> {
  const signature = String.fromCharCode(...bytes.subarray(0, 5));
  if (bytes.byteLength < 5 || signature !== '%PDF-') {
    throw new Error('The PDF renderer returned an invalid document.');
  }

  const parsed = await PDFDocument.load(bytes);
  if (parsed.getPageCount() < 1) {
    throw new Error('The PDF renderer returned a document without any pages.');
  }

  return bytes;
}

export async function renderGuestInvoicePdf(document: DocumentSpec): Promise<Uint8Array> {
  validateGuestInvoicePdfContent(document);
  // Guest/free PDFs always use the free Classic design without logo or custom accent.
  return validateGuestInvoicePdf(await renderInvoicePdf(restrictFreeInvoiceLayout(document)));
}
