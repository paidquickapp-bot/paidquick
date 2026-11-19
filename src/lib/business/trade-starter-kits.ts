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

type LabelMaps = { toEs: Map<string, string>; toEn: Map<string, string> };
let labelMaps: LabelMaps | null = null;

/** English ↔ Spanish catalog labels, paired by trade and position (built once, on demand). */
function tradeLabelMaps(): LabelMaps {
  if (labelMaps) return labelMaps;
  const toEs = new Map<string, string>();
  const toEn = new Map<string, string>();
  for (const spanish of Object.values(spanishInvoiceTemplatePages)) {
    const english = invoiceTemplatePages[spanish.enSlug as InvoiceTemplateSlug];
    if (!english) continue;
    english.lineItems.forEach((item, index) => {
      const es = spanish.lineItems[index]?.label;
      if (!es) return;
      if (!toEs.has(item.label)) toEs.set(item.label, es);
      if (!toEn.has(es)) toEn.set(es, item.label);
    });
  }
  labelMaps = { toEs, toEn };
  return labelMaps;
}

/**
 * The same trade starter line in the other customer-document language, or null when the
 * description isn't an untouched catalog label (anything the user typed or edited stays as is).
 */
export function translateTradeStarterDescription(
  description: string,
  language: 'en' | 'es',
): string | null {
  const maps = tradeLabelMaps();
  const text = description.trim();
  if (!text) return null;
  if (language === 'es') return maps.toEs.get(text) ?? (maps.toEn.has(text) ? text : null);
  return maps.toEn.get(text) ?? (maps.toEs.has(text) ? text : null);
}
