// @polsia:user-owned — budget calculation and normalization coverage.
import { describe, expect, it } from 'vitest';
import {
  calculateRemainingCents,
  createSampleBudgetPlan,
  formatBudgetCents,
  MAX_BUDGET_STORAGE_LENGTH,
  mergeImportedIncomeEntries,
  normalizeBudgetPlan,
  parseBudgetStorage,
  serializeBudgetPlan,
  sumBudgetEntries,
} from '@/lib/business/budget';
import { MAX_BUDGET_ENTRIES } from '@/lib/contracts/budget';

describe('PaidQuick budget calculations', () => {
  it('calculates the sample monthly cash budget in integer cents', () => {
    const plan = createSampleBudgetPlan();

    expect(plan.income.map(({ label, amountCents }) => ({ label, amountCents }))).toEqual([
      { label: 'Painting jobs', amountCents: 450000 },
      { label: 'Small repair jobs', amountCents: 150000 },
    ]);
    expect(plan.bills.map(({ label, amountCents }) => ({ label, amountCents }))).toEqual([
      { label: 'Housing', amountCents: 150000 },
      { label: 'Utilities and phone', amountCents: 30000 },
      { label: 'Groceries', amountCents: 45000 },
      { label: 'Vehicle and fuel', amountCents: 45000 },
      { label: 'Insurance', amountCents: 20000 },
      { label: 'Paint and job supplies', amountCents: 60000 },
      { label: 'Marketing and software', amountCents: 15000 },
      { label: 'Other expenses', amountCents: 25000 },
    ]);
    expect(sumBudgetEntries(plan.income)).toBe(600000);
    expect(sumBudgetEntries(plan.bills)).toBe(390000);
    expect(calculateRemainingCents(plan)).toBe(210000);
  });

  it('sums integer cents without floating point drift', () => {
    const plan = {
      income: [{ id: 'income', label: 'Project', amountCents: 10001 }],
      bills: [
        { id: 'rent', label: 'Rent', amountCents: 3333 },
        { id: 'phone', label: 'Phone', amountCents: 1668 },
      ],
    };
    expect(sumBudgetEntries(plan.income)).toBe(10001);
    expect(sumBudgetEntries(plan.bills)).toBe(5001);
    expect(calculateRemainingCents(plan)).toBe(5000);
    expect(formatBudgetCents(5000)).toBe('$50.00');
  });

  it('handles zero and negative remaining balances', () => {
    expect(calculateRemainingCents({ income: [], bills: [] })).toBe(0);
    expect(
      calculateRemainingCents({
        income: [{ id: 'i', label: 'Pay', amountCents: 5000 }],
        bills: [{ id: 'b', label: 'Bills', amountCents: 6500 }],
      }),
    ).toBe(-1500);
    expect(formatBudgetCents(-1500)).toBe('-$15.00');
  });

  it('keeps valid entries and safely drops malformed persisted entries', () => {
    expect(
      normalizeBudgetPlan({
        income: [
          { id: 'ok', label: '  Client work  ', amountCents: 12500 },
          { id: 'bad-amount', label: 'Broken', amountCents: -1 },
          { label: 'Missing id', amountCents: 200 },
        ],
        bills: 'not-an-array',
      }),
    ).toEqual({
      income: [{ id: 'ok', label: 'Client work', amountCents: 12500 }],
      bills: [],
    });
  });

  it('round-trips a stored plan without changing integer cents', () => {
    const plan = {
      income: [{ id: 'income', label: 'Contract work', amountCents: 12345 }],
      bills: [
        { id: 'rent', label: 'Rent', amountCents: 9876 },
        { id: 'software', label: 'Software', amountCents: 2499 },
      ],
    };

    expect(parseBudgetStorage(serializeBudgetPlan(plan))).toEqual(plan);
  });

  it('returns null for malformed and over-limit stored data', () => {
    expect(parseBudgetStorage('{not valid json')).toBeNull();
    expect(parseBudgetStorage('x'.repeat(MAX_BUDGET_STORAGE_LENGTH + 1))).toBeNull();
    expect(
      parseBudgetStorage(
        JSON.stringify({
          income: Array.from({ length: MAX_BUDGET_ENTRIES + 1 }, (_, index) => ({
            id: `income-${index}`,
            label: 'Income',
            amountCents: 100,
          })),
          bills: [],
        }),
      ),
    ).toBeNull();
  });

  it('preserves manual income while replacing imported invoice rows without duplicates', () => {
    const plan = {
      income: [
        { id: 'manual', label: 'Manual project', amountCents: 5000 },
        {
          id: 'paid-invoice:invoice-1',
          label: 'PQ-001 · Acme',
          amountCents: 1000,
          source: 'paid-invoice' as const,
          sourceInvoiceId: 'invoice-1',
        },
      ],
      bills: [],
    };

    expect(
      mergeImportedIncomeEntries(plan, [
        { invoiceId: 'invoice-1', label: 'PQ-001 · Acme', amountCents: 2500 },
        { invoiceId: 'invoice-2', label: 'PQ-002 · Beta', amountCents: 3000 },
      ]),
    ).toEqual({
      income: [
        { id: 'manual', label: 'Manual project', amountCents: 5000 },
        {
          id: 'paid-invoice:invoice-1',
          label: 'PQ-001 · Acme',
          amountCents: 2500,
          source: 'paid-invoice',
          sourceInvoiceId: 'invoice-1',
        },
        {
          id: 'paid-invoice:invoice-2',
          label: 'PQ-002 · Beta',
          amountCents: 3000,
          source: 'paid-invoice',
          sourceInvoiceId: 'invoice-2',
        },
      ],
      bills: [],
    });
  });
});
