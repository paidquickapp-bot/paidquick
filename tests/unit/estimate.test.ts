import { describe, expect, it } from 'vitest';
import {
  resolveEstimateSenderName,
  withEstimateSenderName,
  canAcceptEstimate,
  canConvertEstimate,
  canRejectEstimate,
  matchesDepositAmount,
  normalizeEstimateDocument,
  resolveEstimateDecision,
  validateDeposit,
  withEstimateReference,
} from '@/lib/business/estimate';
import { buildInvoiceDocument } from '@/lib/business/invoice';
import type { DocumentSpec } from '@/lib/pdf/schema';

describe('estimate rules', () => {
  it('uses the saved business name and falls back to the persisted account name', () => {
    expect(
      resolveEstimateSenderName(' TEST - PaidQuick (Claude validation) ', 'William Wallace'),
    ).toBe('TEST - PaidQuick (Claude validation)');
    expect(resolveEstimateSenderName('   ', 'William Wallace')).toBe('William Wallace');
  });

  it('applies the resolved sender to the PDF document From metadata', () => {
    const document: DocumentSpec = {
      title: 'ESTIMATE',
      meta: [
        { label: 'From', value: 'William Wallace | william@example.test | Austin, TX' },
        { label: 'Due date', value: '2026-10-29' },
      ],
    };

    expect(withEstimateSenderName(document, 'TEST - PaidQuick (Claude validation)').meta).toEqual([
      {
        label: 'From',
        value: 'TEST - PaidQuick (Claude validation) | william@example.test | Austin, TX',
      },
      { label: 'Due date', value: '2026-10-29' },
    ]);
    expect(withEstimateSenderName(document, 'William Wallace').meta?.[0]).toEqual({
      label: 'From',
      value: 'William Wallace | william@example.test | Austin, TX',
    });
  });

  it('repairs invoice wording in a previously stored estimate document', () => {
    const normalized = normalizeEstimateDocument({
      title: 'Invoice EST-1042',
      subtitle: 'Invoice EST-1042 | Prepared for Acme',
      meta: [
        { label: 'Invoice number', value: 'EST-1042' },
        { label: 'Payment terms', value: 'Custom — 14 days' },
      ],
    });

    expect(normalized.title).toBe('Estimate EST-1042');
    expect(normalized.subtitle).toBe('Estimate EST-1042 | Prepared for Acme');
    expect(normalized.meta).toContainEqual({ label: 'Estimate number', value: 'EST-1042' });
    expect(normalized.meta).toContainEqual({
      label: 'Payment terms',
      value: 'Custom — 14 days',
    });
    expect(normalized.meta).not.toContainEqual(
      expect.objectContaining({ label: 'Invoice number' }),
    );
  });

  it('accepts deposits only between one dollar and the estimate total', () => {
    expect(validateDeposit(null, 1000)).toBeNull();
    expect(validateDeposit(99, 1000)).toContain('$1.00');
    expect(validateDeposit(1001, 1000)).toContain('greater');
    expect(validateDeposit(500, 1000)).toBeNull();
  });

  it('allows only sent estimates to be accepted and accepted estimates to convert', () => {
    expect(canAcceptEstimate('draft')).toBe(false);
    expect(canAcceptEstimate('sent')).toBe(true);
    expect(canConvertEstimate('accepted')).toBe(true);
    expect(canConvertEstimate('converted')).toBe(true);
    expect(canConvertEstimate('sent')).toBe(false);
  });

  it('enforces the account-free estimate decision lifecycle', () => {
    expect(resolveEstimateDecision('sent', 'accepted')).toBe('accepted');
    expect(resolveEstimateDecision('sent', 'rejected')).toBe('rejected');
    expect(canRejectEstimate('sent')).toBe(true);
    expect(resolveEstimateDecision('accepted', 'rejected')).toBeNull();
    expect(resolveEstimateDecision('rejected', 'accepted')).toBeNull();
    expect(resolveEstimateDecision('cancelled', 'accepted')).toBeNull();
    expect(resolveEstimateDecision('converted', 'accepted')).toBeNull();
  });

  it('keeps the estimate number as a visible invoice reference', () => {
    const invoice = buildInvoiceDocument(
      {
        businessName: 'Studio',
        businessContact: '',
        businessAddress: '',
        clientName: 'Client',
        clientContact: '',
        clientAddress: '',
        invoiceNumber: 'INV-001',
        issueDate: '2026-10-25',
        dueDate: '2026-11-08',
        taxRate: '0',
        notes: '',
        lineItems: [{ id: 'line-1', description: 'Work', quantity: '1', rate: '10.00' }],
      },
      'classic',
    );
    const document = withEstimateReference(invoice.documentSpec, 'EST-1001');

    expect(document.meta).toContainEqual({ label: 'Invoice number', value: 'INV-001' });
    expect(document.meta).toContainEqual({ label: 'Estimate reference', value: 'EST-1001' });
  });

  it('matches only the buyer-paid gross amount to a fixed deposit', () => {
    expect(matchesDepositAmount(1250, 12.5)).toBe(true);
    expect(matchesDepositAmount(1250, 12.49)).toBe(false);
    expect(matchesDepositAmount(1250, null)).toBe(false);
  });
});
