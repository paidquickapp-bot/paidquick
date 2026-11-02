import { describe, expect, it } from 'vitest';
import { buildInvoiceDocument } from '@/lib/business/invoice';
import { applyInvoiceAttribution, PAIDQUICK_ATTRIBUTION } from '@/lib/business/invoice-attribution';

const draft = {
  businessName: 'Sample Studio',
  businessContact: '',
  businessAddress: '',
  clientName: 'Sample Client',
  clientContact: '',
  clientAddress: '',
  invoiceNumber: 'INV-1001',
  issueDate: '2026-10-18',
  dueDate: '2026-11-01',
  taxRate: '0',
  notes: '',
  lineItems: [{ id: 'line-1', description: 'Design', quantity: '1', rate: '100' }],
};

describe('invoice attribution', () => {
  it.each(['classic', 'modern', 'minimal'] as const)(
    'appears in the %s free template',
    (template) => {
      const result = buildInvoiceDocument(draft, template);
      expect(result.documentSpec.footer).toContain(PAIDQUICK_ATTRIBUTION);
    },
  );

  it('is removed only when the trusted Pro setting is enabled', () => {
    const result = buildInvoiceDocument(draft, 'classic', {
      invoiceAccentColor: null,
      logoDataUrl: null,
      hidePaidQuickFooter: true,
    });
    expect(result.documentSpec.footer).not.toContain(PAIDQUICK_ATTRIBUTION);
    expect(result.documentSpec.footer).toContain('Thank you for your business.');
  });

  it('cannot be removed from a free document by caller-supplied footer data', () => {
    const result = applyInvoiceAttribution({ title: 'INVOICE', footer: 'Custom footer' }, false);
    expect(result.footer).toBe(`Custom footer ${PAIDQUICK_ATTRIBUTION}`);
  });
});
