// @polsia:user-owned — public invoice count display rules and testimonial rendering helpers.
import { describe, expect, it } from 'vitest';
import {
  formatPublicInvoiceCount,
  PUBLIC_INVOICE_COUNT_MINIMUM,
  publicInvoiceCountToShow,
} from '@/lib/business/invoice-count-display';
import { testimonialsContent } from '@/lib/testimonials/content';
import { splitQuoteByPhrases, testimonialAttribution } from '@/lib/testimonials/quote-parts';

describe('publicInvoiceCountToShow', () => {
  it('hides anything under the minimum or not a real count', () => {
    expect(PUBLIC_INVOICE_COUNT_MINIMUM).toBe(100);
    expect(publicInvoiceCountToShow(99)).toBeNull();
    expect(publicInvoiceCountToShow(0)).toBeNull();
    expect(publicInvoiceCountToShow(null)).toBeNull();
    expect(publicInvoiceCountToShow(undefined)).toBeNull();
    expect(publicInvoiceCountToShow(Number.NaN)).toBeNull();
    expect(publicInvoiceCountToShow(150.5)).toBeNull();
    expect(publicInvoiceCountToShow('2431')).toBeNull();
  });

  it('shows counts at or above the minimum', () => {
    expect(publicInvoiceCountToShow(100)).toBe(100);
    expect(publicInvoiceCountToShow(2431)).toBe(2431);
  });

  it('groups digits per language', () => {
    expect(formatPublicInvoiceCount(2431)).toBe('2,431');
    expect(formatPublicInvoiceCount(12431, 'es')).toMatch(/^12.431$/);
  });
});

describe('testimonial helpers', () => {
  it('keeps the quote text intact while marking bold phrases', () => {
    for (const item of testimonialsContent.items) {
      const parts = splitQuoteByPhrases(item.quote, item.boldPhrases);
      expect(parts.map((part) => part.text).join('')).toBe(item.quote);
      expect(parts.filter((part) => part.bold).map((part) => part.text)).toEqual(
        item.boldPhrases ?? [],
      );
    }
  });

  it('ignores phrases that are not in the quote', () => {
    expect(splitQuoteByPhrases('Fast and simple.', ['missing', 'simple'])).toEqual([
      { text: 'Fast and ', bold: false },
      { text: 'simple', bold: true },
      { text: '.', bold: false },
    ]);
  });

  it('only shows trade and city the owner filled in', () => {
    expect(testimonialAttribution({})).toBeNull();
    expect(testimonialAttribution({ authorTrade: 'Lawn care' })).toBe('Lawn care');
    expect(testimonialAttribution({ authorTrade: 'Lawn care', authorCity: 'Austin, TX' })).toBe(
      'Lawn care · Austin, TX',
    );
    expect(testimonialAttribution({ authorTrade: '  ', authorCity: 'Austin, TX' })).toBe(
      'Austin, TX',
    );
  });
});
