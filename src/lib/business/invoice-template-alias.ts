// @polsia:user-owned — maps what people type after /invoice-templates/ to a real
// /invoice-template/<slug> page (exact slug or an everyday trade name).
import {
  type InvoiceTemplateSlug,
  invoiceTemplateSlugs,
} from '@/lib/business/invoice-template-pages';

const tradeAliases: Record<string, InvoiceTemplateSlug> = {
  painter: 'painting',
  painters: 'painting',
  cleaner: 'cleaning',
  cleaners: 'cleaning',
  lawn: 'lawn-care',
  lawncare: 'lawn-care',
  'lawn-service': 'lawn-care',
  landscaper: 'landscaping',
  landscapers: 'landscaping',
  handymen: 'handyman',
  'pressure-wash': 'pressure-washing',
  electrical: 'electrician',
  plumber: 'plumbing',
  contractor: 'general-contractor',
  contractors: 'general-contractor',
  remodel: 'remodeling',
  remodeler: 'remodeling',
  remodelers: 'remodeling',
  renovation: 'remodeling',
};

/** Returns the template slug for an exact slug or a known alias, otherwise null. */
export function resolveInvoiceTemplateSlug(raw: string): InvoiceTemplateSlug | null {
  let slug: string;
  try {
    slug = decodeURIComponent(raw);
  } catch {
    return null;
  }
  slug = slug.trim().toLowerCase();
  if ((invoiceTemplateSlugs as readonly string[]).includes(slug)) {
    return slug as InvoiceTemplateSlug;
  }
  return tradeAliases[slug] ?? null;
}

/** Where /invoice-templates/<raw> should send the visitor. */
export function invoiceTemplatesRedirectTarget(raw: string): string {
  const slug = resolveInvoiceTemplateSlug(raw);
  return slug ? `/invoice-template/${slug}` : '/invoice-templates';
}
