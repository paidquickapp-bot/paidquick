// @polsia:user-owned — pure Pro expense normalization and monthly grouping.

export interface ExpenseAggregationInput {
  id: string;
  expenseDate: string | Date;
  amountCents: number;
}

export interface ExpenseMonth {
  month: string;
  label: string;
  expenseCents: number;
}

function validDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function normalizeExpenseDate(value: string | Date): string | null {
  const date = validDate(value);
  if (!date) return null;
  return date.toISOString().slice(0, 10);
}

export function normalizeExpenseAmountCents(value: number): number {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

export function expenseMonthKey(value: string | Date): string | null {
  const date = validDate(value);
  if (!date) return null;
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(month: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${month}-01T00:00:00.000Z`));
}

export function sumExpenseCents(expenses: readonly ExpenseAggregationInput[]): number {
  return expenses.reduce(
    (total, expense) => total + normalizeExpenseAmountCents(expense.amountCents),
    0,
  );
}

export function groupExpensesByMonth(expenses: readonly ExpenseAggregationInput[]): ExpenseMonth[] {
  const months = new Map<string, ExpenseMonth>();
  for (const expense of expenses) {
    const month = expenseMonthKey(expense.expenseDate);
    const amountCents = normalizeExpenseAmountCents(expense.amountCents);
    if (!month || amountCents === 0) continue;
    const current = months.get(month) ?? { month, label: monthLabel(month), expenseCents: 0 };
    current.expenseCents += amountCents;
    months.set(month, current);
  }
  return [...months.values()].sort((left, right) => right.month.localeCompare(left.month));
}
