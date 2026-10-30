// @polsia:user-owned — income aggregation and tax estimate coverage.

import { describe, expect, it } from 'vitest';
import {
  aggregateIncome,
  calculateEstimatedSetAsideCents,
  normalizeIncomeTaxRate,
} from '@/lib/business/income';

const now = new Date('2026-10-15T12:00:00.000Z');

describe('PaidQuick Pro income aggregation', () => {
  it('groups paid cash by payment month and keeps partial balances outstanding', () => {
    const result = aggregateIncome(
      [
        {
          id: 'invoice-a',
          invoiceNumber: 'PQ-001',
          clientName: 'Acme Studio',
          totalCents: 10000,
          issueDate: '2026-09-20',
          dueDate: '2026-10-20',
          status: 'sent',
        },
        {
          id: 'invoice-b',
          invoiceNumber: 'PQ-002',
          clientName: 'Northstar Co',
          totalCents: 20000,
          issueDate: '2026-10-01',
          dueDate: '2026-11-01',
          status: 'viewed',
        },
      ],
      [
        { invoiceId: 'invoice-a', amountCents: 4000, settledAt: '2026-10-02T10:00:00.000Z' },
        { invoiceId: 'invoice-b', amountCents: 20000, settledAt: '2026-10-03T10:00:00.000Z' },
      ],
      25,
      now,
    );

    expect(result.paidCents).toBe(24000);
    expect(result.outstandingCents).toBe(6000);
    expect(result.currentMonthPaidCents).toBe(24000);
    expect(result.currentMonthExpectedCents).toBe(6000);
    expect(result.months).toEqual([
      {
        month: '2026-10',
        label: 'Oct 2026',
        issuedCents: 20000,
        paidCents: 24000,
        outstandingCents: 6000,
        expenseCents: 0,
        netCashCents: 24000,
      },
      {
        month: '2026-09',
        label: 'Sep 2026',
        issuedCents: 10000,
        paidCents: 0,
        outstandingCents: 0,
        expenseCents: 0,
        netCashCents: 0,
      },
    ]);
    expect(result.clients).toEqual([
      {
        clientName: 'Northstar Co',
        invoiceCount: 1,
        invoicedCents: 20000,
        paidCents: 20000,
        outstandingCents: 0,
      },
      {
        clientName: 'Acme Studio',
        invoiceCount: 1,
        invoicedCents: 10000,
        paidCents: 4000,
        outstandingCents: 6000,
      },
    ]);
  });

  it('only counts the settled records supplied by the server and groups invoice projections once', () => {
    const result = aggregateIncome(
      [
        {
          id: 'invoice-a',
          invoiceNumber: 'PQ-001',
          clientName: 'Acme Studio',
          totalCents: 10000,
          issueDate: '2026-10-01',
          dueDate: '2026-10-31',
          status: 'partial',
        },
      ],
      [
        { invoiceId: 'invoice-a', amountCents: 2500, settledAt: '2026-10-02T10:00:00.000Z' },
        { invoiceId: 'invoice-a', amountCents: 1500, settledAt: '2026-10-04T10:00:00.000Z' },
      ],
      50,
      now,
    );

    expect(result.paidInvoices).toEqual([
      {
        invoiceId: 'invoice-a',
        invoiceNumber: 'PQ-001',
        clientName: 'Acme Studio',
        amountCents: 4000,
        paymentMonth: '2026-10',
      },
    ]);
    expect(result.expectedUnpaidInvoices[0]?.amountCents).toBe(6000);
    expect(result.estimatedSetAsideCents).toBe(2000);
    expect(result.disclaimer).toBe('Estimate, not tax advice');
  });

  it('uses safe default and custom percentage bounds with integer-cent rounding', () => {
    expect(normalizeIncomeTaxRate(undefined)).toBe(25);
    expect(normalizeIncomeTaxRate(-1)).toBe(25);
    expect(normalizeIncomeTaxRate(101)).toBe(25);
    expect(normalizeIncomeTaxRate(0)).toBe(0);
    expect(normalizeIncomeTaxRate(100)).toBe(100);
    expect(calculateEstimatedSetAsideCents(101, 50)).toBe(51);
    expect(calculateEstimatedSetAsideCents(10000, 0)).toBe(0);
    expect(calculateEstimatedSetAsideCents(10000, 100)).toBe(10000);
  });

  it('includes expense-only months in totals and keeps tax based on paid income', () => {
    const result = aggregateIncome(
      [
        {
          id: 'invoice-a',
          invoiceNumber: 'PQ-001',
          clientName: 'Acme Studio',
          totalCents: 10000,
          issueDate: '2026-10-01',
          dueDate: '2026-10-31',
          status: 'sent',
        },
      ],
      [{ invoiceId: 'invoice-a', amountCents: 10000, settledAt: '2026-10-04T10:00:00.000Z' }],
      25,
      now,
      [{ id: 'expense-a', expenseDate: '2026-09-20', amountCents: 2500 }],
    );

    expect(result.totalExpensesCents).toBe(2500);
    expect(result.currentMonthExpensesCents).toBe(0);
    expect(result.netCashCents).toBe(7500);
    expect(result.estimatedSetAsideCents).toBe(2500);
    expect(result.months).toEqual([
      {
        month: '2026-10',
        label: 'Oct 2026',
        issuedCents: 10000,
        paidCents: 10000,
        outstandingCents: 0,
        expenseCents: 0,
        netCashCents: 10000,
      },
      {
        month: '2026-09',
        label: 'Sep 2026',
        issuedCents: 0,
        paidCents: 0,
        outstandingCents: 0,
        expenseCents: 2500,
        netCashCents: -2500,
      },
    ]);
    expect(result.disclaimer).toBe('Estimate, not tax advice');
  });

  it('counts outstanding balances only for eligible hosted-invoice lifecycle states', () => {
    const result = aggregateIncome(
      [
        {
          id: 'draft',
          invoiceNumber: 'PQ-DRAFT',
          clientName: 'Draft Client',
          totalCents: 9000,
          issueDate: '2026-10-01',
          dueDate: '2026-10-31',
          status: 'draft',
        },
        ...(['sent', 'viewed', 'partial', 'payment-reported'] as const).map((status, index) => ({
          id: status,
          invoiceNumber: `PQ-${index + 1}`,
          clientName: `${status} client`,
          totalCents: (index + 1) * 1000,
          issueDate: '2026-10-01',
          dueDate: '2026-10-31',
          status,
        })),
      ],
      [],
      25,
      now,
    );

    expect(result.outstandingCents).toBe(10000);
    expect(result.months[0]?.outstandingCents).toBe(10000);
    expect(
      result.clients.find((client) => client.clientName === 'Draft Client')?.outstandingCents,
    ).toBe(0);
  });
});
