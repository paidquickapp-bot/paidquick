// @polsia:user-owned — pure payment-receipt document construction.
import { type DocumentSpec, documentSpecSchema } from '@/lib/pdf/schema';

function safeInvoiceNumber(value: string): string {
  return value.replace(/[^a-zA-Z0-9-]+/g, '-') || 'invoice';
}

export function buildInvoiceReceiptDocument(input: {
  invoiceNumber: string;
  paidAt: Date | string;
  amountCents: number;
  method: string;
}): { documentSpec: DocumentSpec; fileName: string } {
  const paidAt = input.paidAt instanceof Date ? input.paidAt : new Date(input.paidAt);
  const paidDate = Number.isNaN(paidAt.getTime())
    ? 'Date unavailable'
    : paidAt.toISOString().slice(0, 10);
  const documentSpec = documentSpecSchema.parse({
    title: 'Payment receipt',
    subtitle: `Invoice ${input.invoiceNumber}`,
    meta: [
      { label: 'Invoice number', value: input.invoiceNumber },
      { label: 'Paid date', value: paidDate },
      { label: 'Payment method', value: input.method },
    ],
    totalCents: input.amountCents,
    notes:
      'Payment received and recorded by the invoice sender. Keep this receipt for your records.',
    footer: 'Generated with PaidQuick.',
  });
  return {
    documentSpec,
    fileName: `paidquick-receipt-${safeInvoiceNumber(input.invoiceNumber)}-${paidDate}.pdf`,
  };
}
