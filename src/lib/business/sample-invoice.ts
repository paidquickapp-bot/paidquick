// @polsia:user-owned — the clearly labeled sample PDF behind "See a sample PDF" on /invoice.
// Example job from the operating brief (Rivera Painting Co. / Maria Lopez / interior repaint).

import { localizeDocumentSpec } from '@/lib/business/document-language';
import { buildInvoiceDocument, type InvoiceDraft } from '@/lib/business/invoice';
import type { DocumentSpec } from '@/lib/pdf/schema';

export type SampleInvoiceLanguage = 'en' | 'es';

const SAMPLE_COPY = {
  en: {
    business: 'SAMPLE - Rivera Painting Co. (example)',
    client: 'Maria Lopez (example client)',
    number: 'SAMPLE-1001',
    lines: [
      { description: 'Interior repaint: living room and hallway (example)', rate: '1450' },
      { description: 'Paint and supplies (example)', rate: '400' },
    ],
    notes:
      'SAMPLE ONLY - example data, not a real invoice.\nPayment: Venmo @your-name (example)\nMake your own free invoice, no signup: paidquickapp.com/invoice',
    fileName: 'paidquick-SAMPLE-invoice.pdf',
  },
  es: {
    business: 'MUESTRA - Rivera Painting Co. (ejemplo)',
    client: 'Maria Lopez (cliente de ejemplo)',
    number: 'MUESTRA-1001',
    lines: [
      { description: 'Pintura interior: sala y pasillo (ejemplo)', rate: '1450' },
      { description: 'Pintura y materiales (ejemplo)', rate: '400' },
    ],
    notes:
      'SOLO MUESTRA - datos de ejemplo, no es una factura real.\nPago: Venmo @tu-nombre (ejemplo)\nHaz tu factura gratis, sin registrarte: paidquickapp.com/invoice',
    fileName: 'paidquick-MUESTRA-factura.pdf',
  },
} as const;

function isoDate(date: Date, offsetDays = 0): string {
  const copy = new Date(date);
  copy.setUTCDate(copy.getUTCDate() + offsetDays);
  return copy.toISOString().slice(0, 10);
}

/** Free Classic sample invoice, labeled SAMPLE / MUESTRA in the business, number, lines and notes. */
export function buildSampleInvoiceDocument(
  language: SampleInvoiceLanguage,
  today = new Date(),
): { documentSpec: DocumentSpec; fileName: string } {
  const copy = SAMPLE_COPY[language];
  const draft: InvoiceDraft = {
    businessName: copy.business,
    businessContact: '',
    businessAddress: '',
    clientName: copy.client,
    clientContact: '',
    clientAddress: '',
    invoiceNumber: copy.number,
    issueDate: isoDate(today),
    dueDate: isoDate(today, 14),
    taxRate: '0',
    notes: copy.notes,
    lineItems: copy.lines.map((line, index) => ({
      id: `line-${index + 1}`,
      description: line.description,
      quantity: '1',
      rate: line.rate,
    })),
  };
  const { documentSpec } = buildInvoiceDocument(draft, 'classic', null, undefined, {
    paymentTermsDays: 14,
  });
  return {
    documentSpec: localizeDocumentSpec(documentSpec, language, 'invoice'),
    fileName: copy.fileName,
  };
}
