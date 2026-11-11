import { describe, expect, it } from 'vitest';
import {
  invoiceTemplatesRedirectTarget,
  resolveInvoiceTemplateSlug,
} from '@/lib/business/invoice-template-alias';

describe('invoice template alias redirect', () => {
  it('sends an exact trade slug to its template page', () => {
    expect(invoiceTemplatesRedirectTarget('painting')).toBe('/invoice-template/painting');
    expect(invoiceTemplatesRedirectTarget('lawn-care')).toBe('/invoice-template/lawn-care');
    expect(invoiceTemplatesRedirectTarget('Cleaning')).toBe('/invoice-template/cleaning');
  });

  it('maps everyday trade names', () => {
    expect(resolveInvoiceTemplateSlug('painter')).toBe('painting');
    expect(resolveInvoiceTemplateSlug('cleaners')).toBe('cleaning');
    expect(resolveInvoiceTemplateSlug('lawn')).toBe('lawn-care');
  });

  it('sends unknown or malformed slugs to the template directory', () => {
    expect(invoiceTemplatesRedirectTarget('spaceships')).toBe('/invoice-templates');
    expect(invoiceTemplatesRedirectTarget('%E0%A4%A')).toBe('/invoice-templates');
  });
});
