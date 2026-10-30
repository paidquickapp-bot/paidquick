// @polsia:user-owned — expense normalization and grouping coverage.

import { describe, expect, it } from 'vitest';
import {
  expenseMonthKey,
  groupExpensesByMonth,
  normalizeExpenseAmountCents,
  normalizeExpenseDate,
} from '@/lib/business/expenses';
import { expenseCreateSchema, expenseItemSchema } from '@/lib/contracts/expenses';

describe('PaidQuick Pro expense helpers', () => {
  it('normalizes date-only values in UTC and keeps only positive integer cents', () => {
    expect(normalizeExpenseDate('2026-10-07')).toBe('2026-10-07');
    expect(normalizeExpenseDate(new Date('2026-10-07T23:00:00.000Z'))).toBe('2026-10-07');
    expect(normalizeExpenseDate('not-a-date')).toBeNull();
    expect(normalizeExpenseAmountCents(1250)).toBe(1250);
    expect(normalizeExpenseAmountCents(12.5)).toBe(0);
    expect(normalizeExpenseAmountCents(0)).toBe(0);
    expect(expenseMonthKey('2026-10-07')).toBe('2026-10');
  });

  it('groups expenses by month and sorts newest month first', () => {
    expect(
      groupExpensesByMonth([
        { id: 'one', expenseDate: '2026-09-20', amountCents: 2500 },
        { id: 'two', expenseDate: '2026-10-02', amountCents: 1250 },
        { id: 'three', expenseDate: '2026-10-14', amountCents: 750 },
        { id: 'invalid', expenseDate: 'not-a-date', amountCents: 900 },
      ]),
    ).toEqual([
      { month: '2026-10', label: 'Oct 2026', expenseCents: 2000 },
      { month: '2026-09', label: 'Sep 2026', expenseCents: 2500 },
    ]);
  });

  it('bounds categories, notes, amounts, and receipt metadata', () => {
    expect(
      expenseCreateSchema.safeParse({
        expenseDate: '2026-10-07',
        amountCents: 1250,
        category: 'Software',
        note: 'Annual license',
        receipt: {
          fileName: 'receipt.png',
          mimeType: 'image/png',
          data: 'aGVsbG8=',
        },
      }).success,
    ).toBe(true);
    expect(
      expenseCreateSchema.safeParse({
        expenseDate: '2026-10-07',
        amountCents: 0,
        category: '',
        note: 'x'.repeat(1001),
      }).success,
    ).toBe(false);
    expect(
      expenseItemSchema.safeParse({
        id: 'expense-1',
        expenseDate: '2026-10-07',
        amountCents: 1250,
        category: 'Office',
        note: null,
        receiptUrl: null,
        receiptFileName: null,
        createdAt: '2026-10-07T12:00:00.000Z',
        updatedAt: '2026-10-07T12:00:00.000Z',
      }).success,
    ).toBe(true);
  });
});
