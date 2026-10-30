// @polsia:user-owned — pure effective invoice payment-document formatting.

import { resolveInvoicePaymentText } from '@/lib/business/payment-links';
import type { PaymentMethodOption } from '@/lib/contracts/invoice-payments';
import type { DocumentSpec } from '@/lib/pdf/schema';

function paymentLines(methods: PaymentMethodOption[]): string[] {
  return methods.flatMap((method) => [
    `${method.label}: ${method.value}`,
    method.actionUrl ? `Payment destination: ${method.actionUrl}` : method.prefillNote,
  ]);
}

export function buildInvoicePaymentDocument(
  document: DocumentSpec,
  methods: PaymentMethodOption[],
  invoiceNumber: string,
): DocumentSpec {
  if (methods.length === 0) return document;

  return {
    ...document,
    notes: [
      document.notes
        ? resolveInvoicePaymentText(
            document.notes,
            invoiceNumber,
            methods.find((method) => method.key === 'cashApp')?.value,
          )
        : undefined,
      'Payment options:',
      ...paymentLines(methods),
    ]
      .filter((line): line is string => Boolean(line?.trim()))
      .join('\n'),
  };
}
