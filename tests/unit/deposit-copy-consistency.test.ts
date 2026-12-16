import { describe, expect, it } from 'vitest';
import { invoiceTemplatePages } from '@/lib/business/invoice-template-pages';
import { tradeLandingPages } from '@/lib/business/trade-landing-pages';

// The free invoice maker rejects negative line items (parseMoneyToCents), so public
// pages must never tell visitors to add a negative "less deposit" line.
const negativeDepositAdvice = [
  /less deposit received/i,
  /menos dep[oó]sito recibido/i,
  /en negativo/i,
  /as a credit/i,
];

describe('deposit copy matches what the free invoice maker does', () => {
  const allCopy = JSON.stringify({ tradeLandingPages, invoiceTemplatePages });

  it('never suggests a negative deposit line item', () => {
    for (const pattern of negativeDepositAdvice) expect(allCopy).not.toMatch(pattern);
  });

  it('explains the free workaround and the Pro feature on the contractor pages', () => {
    const en = JSON.stringify(tradeLandingPages.contractors.faq);
    expect(en).toMatch(/line items cannot be negative/);
    expect(en).toMatch(/With Pro, record the deposit/);
  });

  it('gives the upgraded trade templates a short hero lead and H1', () => {
    for (const slug of [
      'painting',
      'cleaning',
      'lawn-care',
      'landscaping',
      'general-contractor',
      'pressure-washing',
      'electrician',
      'pest-control',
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
      expect(page.lead).toBeTruthy();
      expect(page.lead).not.toBe(page.intro);
      expect(page.h1).toMatch(/^Free .* Invoice Template$/);
    }
  });
});
