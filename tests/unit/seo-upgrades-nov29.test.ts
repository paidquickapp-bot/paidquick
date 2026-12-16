// @polsia:user-owned — checks for the Nov 29 SEO upgrades (invoice FAQ, estimate template, worked examples).
import { describe, expect, it } from 'vitest';
import {
  estimateTemplatePages,
  estimateTemplateUpgrades,
} from '@/lib/business/estimate-template-pages';
import { INVOICE_PAGE_FAQ_EN } from '@/lib/business/invoice-page-faq';
import { invoiceTemplatePages } from '@/lib/business/invoice-template-pages';

const cents = (value: string) => Math.round(Number(value.replace(/[$,]/g, '')) * 100);

describe('Nov 29 SEO upgrades', () => {
  it('keeps the /invoice FAQ honest about free vs Pro', () => {
    expect(INVOICE_PAGE_FAQ_EN.length).toBeGreaterThanOrEqual(5);
    const text = JSON.stringify(INVOICE_PAGE_FAQ_EN);
    expect(text).toMatch(/unlimited invoices/);
    expect(text).toMatch(/never processes or holds/);
    expect(text).toMatch(/Pay Now buttons and invoice links are part of PaidQuick Pro/);
    expect(text).not.toMatch(/free (automatic|automated) reminders/i);
  });

  it('adds up every worked example and matches the prefilled sample lines', () => {
    for (const page of Object.values(invoiceTemplatePages)) {
      const example = page.workedExample;
      if (!example) continue;
      const sum = example.lines.reduce((total, line) => total + cents(line.amount), 0);
      expect(sum, page.slug).toBe(cents(example.total));
    }
    for (const slug of [
      'pressure-washing',
      'electrician',
      'pest-control',
      'painting',
      'tree-service',
      'roofing',
      'flooring',
      'fencing',
      'drywall',
      'plumbing',
      'hvac',
      'remodeling',
    ] as const) {
      const page = invoiceTemplatePages[slug];
      const sampleSum = page.lineItems.reduce(
        (total, item) => total + cents(item.example.split('=')[1]?.trim() ?? '0'),
        0,
      );
      expect(sampleSum, slug).toBe(cents(page.workedExample?.total ?? '0'));
    }
  });

  it('labels estimates as Pro and keeps the estimate example math right', () => {
    for (const [slug, upgrade] of Object.entries(estimateTemplateUpgrades)) {
      expect(estimateTemplatePages[slug as keyof typeof estimateTemplatePages]).toBeDefined();
      if (!upgrade) continue;
      expect(upgrade.freeOption).toMatch(/PaidQuick Pro/);
      const sum = upgrade.workedExample.lines.reduce((t, line) => t + cents(line.amount), 0);
      expect(sum).toBe(cents(upgrade.workedExample.total));
    }
  });
});
