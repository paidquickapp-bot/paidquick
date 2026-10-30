import { describe, expect, it, vi } from 'vitest';
import { runEstimateDraftSave } from '@/lib/business/estimate-draft-flow';
import { buildEstimateDocument } from '@/lib/business/estimate';
import {
  buildInvoiceDocument,
  calculateInvoiceTotals,
  type InvoiceDraft,
} from '@/lib/business/invoice';
import { estimateCreateRequestSchema } from '@/lib/contracts/estimate';

const draft: InvoiceDraft = {
  businessName: 'North Star Studio',
  businessContact: 'owner@example.com',
  businessAddress: 'Austin, TX',
  clientName: 'Acme Co.',
  clientContact: 'billing@acme.example',
  clientAddress: 'Austin, TX',
  invoiceNumber: 'EST-20261015',
  issueDate: '2026-10-15',
  dueDate: '2026-10-29',
  taxRate: '8.25',
  notes: 'Thank you.',
  lineItems: [
    { id: 'line-1', description: 'Website design', quantity: '2', rate: '125.00' },
    { id: 'line-2', description: 'Launch support', quantity: '1', rate: '80.00' },
  ],
};

describe('invoice editor estimate drafts', () => {
  it('shows the server save error and never runs the success path when a draft save fails', async () => {
    const onSaved = vi.fn();
    const onFailed = vi.fn();
    const serverError = new Error('The request failed.', {
      cause: { error: 'Unable to save this estimate.' },
    });

    const result = await runEstimateDraftSave(
      async () => {
        throw serverError;
      },
      'Unable to save this estimate draft.',
      onSaved,
      onFailed,
    );

    expect(result).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
    expect(onFailed).toHaveBeenCalledWith('Unable to save this estimate.', serverError);
  });

  it('accepts the shared estimate request shape and rejects an invalid client email', () => {
    expect(
      estimateCreateRequestSchema.safeParse({
        draft,
        template: 'classic',
        clientEmail: draft.clientContact,
        depositCents: null,
      }).success,
    ).toBe(true);
    expect(
      estimateCreateRequestSchema.safeParse({
        draft,
        template: 'classic',
        clientEmail: 'not-an-email',
        depositCents: null,
      }).success,
    ).toBe(false);
  });

  it('maps the shared invoice totals into the saved estimate document', () => {
    const totals = calculateInvoiceTotals(draft);
    const estimate = buildEstimateDocument(draft, 'classic');

    expect(totals).toMatchObject({
      subtotalCents: 33_000,
      taxCents: 2_723,
      totalCents: 35_723,
    });
    expect(estimate.totalCents).toBe(totals.totalCents);
    expect(estimate.documentSpec.title).toBe('ESTIMATE');
  });

  it.each(['classic', 'modern', 'minimal'] as const)(
    'uses estimate-only document wording for the %s template while preserving payment terms',
    (template) => {
      const estimate = buildEstimateDocument(draft, template);
      const numberRow = estimate.documentSpec.meta?.find(
        (row) => row.label === 'Estimate number',
      );
      const invoiceNumberRow = estimate.documentSpec.meta?.find(
        (row) => row.label === 'Invoice number',
      );
      const paymentTermsRow = estimate.documentSpec.meta?.find(
        (row) => row.label === 'Payment terms',
      );

      expect(numberRow).toEqual({ label: 'Estimate number', value: draft.invoiceNumber });
      expect(invoiceNumberRow).toBeUndefined();
      expect(paymentTermsRow).toEqual({ label: 'Payment terms', value: 'Custom — 14 days' });
      expect(estimate.documentSpec.title).not.toContain('INVOICE');
      expect(estimate.documentSpec.subtitle).not.toContain('Invoice');
    },
  );

  it.each(['classic', 'modern', 'minimal'] as const)(
    'keeps the %s invoice document wording unchanged',
    (template) => {
      const invoice = buildInvoiceDocument({ ...draft, invoiceNumber: 'INV-20261015' }, template);
      if (template === 'minimal') {
        expect(invoice.documentSpec.meta).not.toContainEqual(
          expect.objectContaining({ label: 'Estimate number' }),
        );
      } else {
        expect(invoice.documentSpec.meta).toContainEqual({
          label: 'Invoice number',
          value: 'INV-20261015',
        });
      }
    },
  );
});
