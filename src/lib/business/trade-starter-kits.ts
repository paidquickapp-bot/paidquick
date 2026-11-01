// @polsia:user-owned — "Start from a trade" line items, built from the trade template catalog.
//
// Reuses the sample line items already published on /invoice-template/<trade> (and their Spanish
// twins on /es/plantilla-factura/<trade>), so the editor and the template pages never disagree.
// Prices are the catalog's sample numbers — placeholders the user edits. Loaded on demand by the
// editor (dynamic import) because the catalog carries full page copy.
import {
  type InvoiceTemplateSlug,
  invoiceTemplatePages,
} from '@/lib/business/invoice-template-pages';
import { spanishInvoiceTemplatePages } from '@/lib/business/spanish-template-pages';

export type TradeStarterLine = { description: string; quantity: string; rate: string };

/**
 * Turns a catalog example into a starting quantity and rate.
 *   "2 visits × $55.00 = $110.00"          → 2 × 55.00
 *   "Example range: 1 visit × $125–$250"   → 1 × 125.00 (low end of the range)
 *   "Rango de ejemplo: 4 visitas × $120–$260" → 1 × 120.00
 * A range describes the price of the whole line, so its quantity starts at 1.
 */
export function parseCatalogExample(example: string): { quantity: string; rate: string } {
  const body = example.includes(':') ? example.slice(example.indexOf(':') + 1) : example;
  const rateMatch = /×\s*\$\s*([\d,]+(?:\.\d+)?)/.exec(body);
  const isRange = /\$[\d,.]+\s*[–-]\s*\$/.test(body);
  const quantityMatch = /^\s*(\d+(?:\.\d+)?)\b/.exec(body);
  const rateNumber = rateMatch ? Number(rateMatch[1]?.replaceAll(',', '')) : Number.NaN;
  return {
    quantity: !isRange && quantityMatch?.[1] ? quantityMatch[1] : '1',
    rate: Number.isFinite(rateNumber) ? rateNumber.toFixed(2) : '',
  };
}

/** Starter lines for one trade in the customer-document language. */
export function buildTradeStarterLines(
  slug: InvoiceTemplateSlug,
  language: 'en' | 'es',
): TradeStarterLine[] {
  const page = invoiceTemplatePages[slug];
  if (!page) return [];
  const spanish =
    language === 'es'
      ? Object.values(spanishInvoiceTemplatePages).find((candidate) => candidate.enSlug === slug)
      : undefined;
  return page.lineItems.map((item, index) => {
    const { quantity, rate } = parseCatalogExample(item.example);
    const spanishLabel = spanish?.lineItems[index]?.label;
    return { description: spanishLabel ?? item.label, quantity, rate };
  });
}
