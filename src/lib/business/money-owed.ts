// @polsia:user-owned — pure Money Owed aggregation and ordering rules.
import {
  type InvoiceLifecycleStatus,
  isEligibleForOutstandingTotals,
  isValidDateOnly,
} from '@/lib/business/invoice-status';

export type MoneyOwedPaymentStatus = 'succeeded' | 'confirmed' | 'pending' | 'failed' | 'reported';

export interface MoneyOwedPaymentEvent {
  amountCents: number;
  settledAt: Date | string | null;
  status: MoneyOwedPaymentStatus;
}

export interface MoneyOwedInvoiceInput {
  id: string;
  createdAt: Date | string;
  dueDate: string;
  remainingCents: number;
  status: InvoiceLifecycleStatus;
}

export interface MoneyOwedSummary {
  outstandingCents: number;
  overdueCents: number;
  paidThisMonthCents: number;
}

export interface MoneyOwedInvoice extends MoneyOwedInvoiceInput {
  overdueDays: number;
}

function validDate(value: Date | string | null): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function utcDay(value: Date): number {
  return Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate());
}

export function overdueDaysForDate(dueDate: string, now = new Date()): number {
  if (!isValidDateOnly(dueDate)) return 0;
  const due = Date.UTC(
    Number(dueDate.slice(0, 4)),
    Number(dueDate.slice(5, 7)) - 1,
    Number(dueDate.slice(8, 10)),
  );
  const days = Math.floor((utcDay(now) - due) / 86_400_000);
  return Math.max(days, 0);
}

export function isSettledEventInUtcMonth(event: MoneyOwedPaymentEvent, now = new Date()): boolean {
  if (event.status !== 'succeeded' && event.status !== 'confirmed') return false;
  const settledAt = validDate(event.settledAt);
  return (
    settledAt !== null &&
    settledAt.getUTCFullYear() === now.getUTCFullYear() &&
    settledAt.getUTCMonth() === now.getUTCMonth()
  );
}

export function aggregateMoneyOwed<T extends MoneyOwedInvoiceInput>(
  invoices: readonly T[],
  settledEventsByInvoiceId: Readonly<Record<string, readonly MoneyOwedPaymentEvent[]>>,
  now = new Date(),
): { summary: MoneyOwedSummary; items: Array<T & { overdueDays: number }> } {
  let outstandingCents = 0;
  let overdueCents = 0;
  let paidThisMonthCents = 0;

  const items = invoices.map((invoice) => {
    const overdueDays = overdueDaysForDate(invoice.dueDate, now);
    if (isEligibleForOutstandingTotals(invoice.status)) {
      outstandingCents += invoice.remainingCents;
      if (overdueDays > 0) overdueCents += invoice.remainingCents;
    }
    for (const event of settledEventsByInvoiceId[invoice.id] ?? []) {
      if (isSettledEventInUtcMonth(event, now)) paidThisMonthCents += event.amountCents;
    }
    return { ...invoice, overdueDays };
  });

  const originalOrder = new Map(items.map((invoice, index) => [invoice.id, index]));
  const orderedItems = [...items].sort((left, right) => {
    const leftOutstanding = left.remainingCents > 0;
    const rightOutstanding = right.remainingCents > 0;
    const leftDated = isValidDateOnly(left.dueDate);
    const rightDated = isValidDateOnly(right.dueDate);
    const leftGroup = leftOutstanding ? (left.overdueDays > 0 ? 0 : leftDated ? 1 : 2) : 3;
    const rightGroup = rightOutstanding ? (right.overdueDays > 0 ? 0 : rightDated ? 1 : 2) : 3;

    if (leftGroup !== rightGroup) return leftGroup - rightGroup;
    if (leftGroup === 0 && left.overdueDays !== right.overdueDays) {
      return right.overdueDays - left.overdueDays;
    }
    if (leftGroup === 1 && left.dueDate !== right.dueDate) {
      return left.dueDate.localeCompare(right.dueDate);
    }
    return (originalOrder.get(left.id) ?? 0) - (originalOrder.get(right.id) ?? 0);
  });

  return {
    summary: { outstandingCents, overdueCents, paidThisMonthCents },
    items: orderedItems,
  };
}
