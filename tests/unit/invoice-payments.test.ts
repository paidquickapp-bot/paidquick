import { describe, expect, it } from 'vitest';
import { parseMoneyToCents } from '@/lib/business/invoice';
import {
  calculateInvoiceSettlement,
  summarizePayments,
  validatePaymentAmount,
} from '@/lib/business/invoice-payments';

describe('external payment amount parsing', () => {
  it('converts supported currency formats to cents', () => {
    expect(parseMoneyToCents('.50')).toBe(50);
    expect(parseMoneyToCents('0.50')).toBe(50);
    expect(parseMoneyToCents('$0.50')).toBe(50);
    expect(parseMoneyToCents('1,000.00')).toBe(100000);
    expect(parseMoneyToCents('$ 0.50')).toBeNull();
    expect(parseMoneyToCents('1.001')).toBeNull();
  });
});

describe('offline invoice settlement calculations', () => {
  it('projects a partial offline settlement with the remaining balance', () => {
    expect(summarizePayments(10000, [{ amountCents: 2500, status: 'succeeded' }])).toMatchObject({
      paidCents: 2500,
      remainingCents: 7500,
      status: 'partial',
    });
  });

  it('projects an exact settlement as paid', () => {
    expect(summarizePayments(10000, [{ amountCents: 10000, status: 'succeeded' }])).toMatchObject({
      paidCents: 10000,
      remainingCents: 0,
      status: 'paid',
    });
  });

  it('accepts cents above zero and rejects zero or over-balance payments', () => {
    expect(validatePaymentAmount(0, 10000, 0, 0, 1)).toBe('Payment must be at least $0.01.');
    expect(validatePaymentAmount(99, 10000, 0, 0, 1)).toBeNull();
    expect(validatePaymentAmount(50, 10050, 10000, 0, 1)).toBeNull();
    expect(validatePaymentAmount(7501, 10000, 2500, 0)).toBe(
      'Payment cannot be greater than the available balance.',
    );
  });

  it('settles an exact sub-dollar remaining balance without an overpayment', () => {
    const result = summarizePayments(10050, [
      { amountCents: 10000, status: 'succeeded' },
      { amountCents: 50, status: 'succeeded' },
    ]);

    expect(result).toMatchObject({ paidCents: 10050, remainingCents: 0, status: 'paid' });
  });

  it('derives a full settlement from the current settled ledger', () => {
    const settlement = calculateInvoiceSettlement({
      document: { title: 'Invoice', totalCents: 10000 },
      sentAt: null,
      policy: { lateFeeEnabled: false, lateFeeDays: 7 },
      onlinePayments: [{ amountCents: 2500, status: 'succeeded' }],
      offlinePayments: [],
      reports: [],
    });

    expect(settlement.summary).toMatchObject({
      paidCents: 2500,
      remainingCents: 7500,
      status: 'partial',
    });
    expect(settlement.summary.remainingCents).toBe(7500);
  });

  it('keeps a partial report out of settled paid totals until confirmation', () => {
    const settlement = calculateInvoiceSettlement({
      document: { title: 'Invoice', totalCents: 10000 },
      sentAt: null,
      policy: { lateFeeEnabled: false, lateFeeDays: 7 },
      onlinePayments: [],
      offlinePayments: [],
      reports: [{ reportedAmountCents: 4000, status: 'reported' }],
    });

    expect(settlement.summary).toMatchObject({
      paidCents: 0,
      remainingCents: 10000,
      reportedCents: 4000,
      status: 'reported',
    });
  });

  it('keeps a reported 250 dollars separate from a manually recorded 250 dollars', () => {
    const settlement = calculateInvoiceSettlement({
      document: { title: 'Invoice', totalCents: 100000 },
      sentAt: null,
      policy: { lateFeeEnabled: false, lateFeeDays: 7 },
      onlinePayments: [],
      offlinePayments: [{ amountCents: 25000 }],
      reports: [{ reportedAmountCents: 25000, status: 'reported' }],
    });

    expect(settlement.summary).toMatchObject({
      totalCents: 100000,
      paidCents: 25000,
      remainingCents: 75000,
      reportedCents: 25000,
      status: 'reported',
    });
  });

  it('does not count rejected reports as paid or pending amounts', () => {
    const settlement = calculateInvoiceSettlement({
      document: { title: 'Invoice', totalCents: 100000 },
      sentAt: null,
      policy: { lateFeeEnabled: false, lateFeeDays: 7 },
      onlinePayments: [],
      offlinePayments: [{ amountCents: 25000 }],
      reports: [{ reportedAmountCents: 25000, status: 'rejected' }],
    });

    expect(settlement.summary).toMatchObject({
      paidCents: 25000,
      remainingCents: 75000,
      reportedCents: 0,
      status: 'partial',
    });
  });
});
