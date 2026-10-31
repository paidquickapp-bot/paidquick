// @polsia:user-owned — language for guest invoice emails, read from the stored document.
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import { readInvoiceLayout } from '@/lib/pdf/invoice-layout';

/**
 * Language for the guest "email me a copy" messages. Guests have no account, so the
 * stored document is the only persisted signal: a Spanish invoice gets Spanish emails.
 */
export function guestInvoiceEmailLanguage(documentSpec: unknown): DocumentLanguage {
  const layout = readInvoiceLayout(documentSpec);
  if (layout) return layout.language;
  const title =
    documentSpec && typeof documentSpec === 'object' && 'title' in documentSpec
      ? (documentSpec as { title?: unknown }).title
      : null;
  return typeof title === 'string' && /^(FACTURA|Factura)\b/.test(title) ? 'es' : 'en';
}
