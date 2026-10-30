// @polsia:user-owned — fail-open invoice PDF delivery preflight.
import 'server-only';

import { renderDocumentPdf } from '@/lib/pdf/client';
import type { DocumentSpec } from '@/lib/pdf/schema';

export async function preflightInvoicePdf(input: {
  invoiceNumber: string;
  documentSpec: DocumentSpec;
}): Promise<void> {
  try {
    await renderDocumentPdf(input.documentSpec);
  } catch (error) {
    console.error(
      `PaidQuick invoice PDF generation failed for ${input.invoiceNumber}; sending email without attachment.`,
      error,
    );
  }
}
