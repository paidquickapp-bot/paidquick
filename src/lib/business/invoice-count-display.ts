// @polsia:user-owned — pure display rules for the public "invoices made" social-proof count.

/** Below this the count reads as small, so the page shows nothing instead. */
export const PUBLIC_INVOICE_COUNT_MINIMUM = 100;

/** Returns the count to display, or null when it must stay hidden. */
export function publicInvoiceCountToShow(count: unknown): number | null {
  if (typeof count !== 'number' || !Number.isSafeInteger(count)) return null;
  return count >= PUBLIC_INVOICE_COUNT_MINIMUM ? count : null;
}

/** "2,431" (en) / "2431" → "2.431" (es) — grouped the way each audience reads numbers. */
export function formatPublicInvoiceCount(count: number, language: 'en' | 'es' = 'en'): string {
  return new Intl.NumberFormat(language === 'es' ? 'es-US' : 'en-US', {
    maximumFractionDigits: 0,
  }).format(count);
}
