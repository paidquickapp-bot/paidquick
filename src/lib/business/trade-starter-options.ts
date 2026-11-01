// @polsia:user-owned — the small, always-loaded list behind the editor's "Start from a trade" picker.
// The line items themselves live in the trade template catalog and load on demand
// (see trade-starter-kits.ts), so the editor bundle stays light.
import type { InvoiceTemplateSlug } from '@/lib/business/invoice-template-pages';

export type TradeStarterOption = { slug: InvoiceTemplateSlug; en: string; es: string };

/** Most common PaidQuick trades first, then the rest of the template catalog. */
export const TRADE_STARTER_OPTIONS: readonly TradeStarterOption[] = [
  { slug: 'lawn-care', en: 'Lawn care', es: 'Cuidado de césped' },
  { slug: 'pressure-washing', en: 'Pressure washing', es: 'Lavado a presión' },
  { slug: 'cleaning', en: 'Cleaning', es: 'Limpieza' },
  { slug: 'handyman', en: 'Handyman', es: 'Handyman y reparaciones' },
  { slug: 'painting', en: 'Painting', es: 'Pintura' },
  { slug: 'landscaping', en: 'Landscaping', es: 'Jardinería y paisajismo' },
  { slug: 'junk-removal', en: 'Junk removal', es: 'Retiro de basura y escombros' },
  { slug: 'pool-cleaning', en: 'Pool cleaning', es: 'Limpieza de piscinas' },
  { slug: 'mobile-detailing', en: 'Mobile detailing', es: 'Detallado móvil de autos' },
  { slug: 'plumbing', en: 'Plumbing', es: 'Plomería' },
  { slug: 'hvac', en: 'HVAC', es: 'Aire acondicionado (HVAC)' },
  { slug: 'roofing', en: 'Roofing', es: 'Techos' },
];

export function tradeStarterOption(slug: string): TradeStarterOption | undefined {
  return TRADE_STARTER_OPTIONS.find((option) => option.slug === slug);
}
