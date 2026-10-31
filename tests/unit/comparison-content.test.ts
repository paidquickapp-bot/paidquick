import { describe, expect, it } from 'vitest';
import {
  getInvoiceFlyComparisonContent,
  getTopAppsComparisonContent,
  invoiceFlySources,
  NOT_LISTED,
  topAppsSources,
} from '@/lib/comparison/content';
import { navItems } from '@/lib/nav';
import { seoRoutes } from '@/lib/seo-routes';

describe('comparison content', () => {
  it('compares PaidQuick with the top 5 invoicing apps, every cell filled', () => {
    const content = getTopAppsComparisonContent();
    expect(content.columns.map((column) => column.id)).toEqual([
      'paidquick',
      'invoice-fly',
      'invoice-simple',
      'invoice2go',
      'joist',
      'square',
    ]);
    for (const group of content.groups) {
      for (const row of group.rows) {
        for (const column of content.columns) {
          expect(row.values[column.id], `${row.label} / ${column.id}`).toBeDefined();
        }
      }
    }
  });

  it('uses the permanent Pro pricing and sourced competitor prices', () => {
    const content = getTopAppsComparisonContent();
    const [price, yearly] = content.groups[0]?.rows ?? [];
    expect(content.title).toContain('$5/month');
    expect(price?.values.paidquick).toContain('$5/mo');
    expect(price?.values['invoice-fly']).toContain('$39/mo');
    expect(yearly?.values.paidquick).toContain('$39/year');
    expect(yearly?.values['invoice-fly']).toBe('$98.99/year');
    expect(content.cta.href).toBe('/signup?plan=monthly');
    expect(content.disclaimer).toContain('Oct 30, 2026');
    expect(JSON.stringify(content)).not.toMatch(/\$9\/month|\$90\/year|Holiday/);
  });

  it('says "Not listed" instead of guessing about competitor Spanish support', () => {
    const spanish = getTopAppsComparisonContent()
      .groups.flatMap((group) => group.rows)
      .find((row) => row.label === 'Spanish invoices?');
    for (const id of ['invoice-fly', 'invoice-simple', 'invoice2go', 'joist', 'square']) {
      expect(spanish?.values[id]).toBe(NOT_LISTED);
    }
  });

  it('keeps the Invoice Fly page on the refreshed numbers', () => {
    const content = getInvoiceFlyComparisonContent();
    const prices = content.groups[0]?.rows[0]?.values;
    expect(prices?.paidquick).toContain('$5/month');
    expect(prices?.paidquick).toContain('$39/year');
    expect(prices?.['invoice-fly']).toContain('$8.99/week');
    expect(prices?.['invoice-fly']).toContain('$98.99/year');
  });

  it('cites each competitor pricing source', () => {
    const hrefs = topAppsSources.map((source) => source.href);
    expect(hrefs).toEqual(
      expect.arrayContaining([
        'https://invoicefly.com/pricing',
        'https://www.invoicesimple.com/pricing',
        'https://pricingsaas.com/companies/invoice2go',
        'https://www.getonecrew.com/post/joist-pricing',
        'https://wise.com/us/blog/square-invoices-review',
      ]),
    );
    expect(invoiceFlySources.map((source) => source.href)).toContain(
      'https://invoicefly.com/pricing',
    );
  });

  it('links /compare and /es from navigation and the sitemap', async () => {
    const hrefs = navItems.map((item) => item.href);
    expect(hrefs).toContain('/compare');
    expect(hrefs).toContain('/es');
    const paths = (await seoRoutes()).map((route) => route.path);
    expect(paths).toEqual(expect.arrayContaining(['/compare', '/compare/invoice-fly', '/es']));
  });
});
