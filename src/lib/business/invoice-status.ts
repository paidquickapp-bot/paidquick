// @polsia:user-owned — derived hosted-invoice lifecycle status.
import { z } from 'zod';
import type { PaymentSummary } from '@/lib/contracts/invoice-payments';

export const invoiceLifecycleStatusSchema = z.enum([
  'draft',
  'sent',
  'viewed',
  'partial',
  'payment-reported',
  'paid',
  'overdue',
]);

export type InvoiceLifecycleStatus = z.infer<typeof invoiceLifecycleStatusSchema>;

export const invoiceLifecycleStatusLabel: Record<InvoiceLifecycleStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  viewed: 'Viewed',
  partial: 'Partially paid',
  'payment-reported': 'Payment Reported',
  paid: 'Paid',
  overdue: 'Overdue',
};

export function isEligibleForOutstandingTotals(status: InvoiceLifecycleStatus): boolean {
  return (
    status === 'sent' ||
    status === 'viewed' ||
    status === 'partial' ||
    status === 'payment-reported'
  );
}

function toDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isValidDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isPastDueDate(dueDate: string, now = new Date()): boolean {
  if (!isValidDateOnly(dueDate)) return false;
  const due = Date.UTC(
    Number(dueDate.slice(0, 4)),
    Number(dueDate.slice(5, 7)) - 1,
    Number(dueDate.slice(8, 10)),
  );
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return today > due;
}

export function projectInvoiceStatus(input: {
  sentAt: Date | string | null | undefined;
  firstViewedAt: Date | string | null | undefined;
  dueDate: string;
  summary: Pick<PaymentSummary, 'totalCents' | 'paidCents' | 'remainingCents'>;
  reportStatus?: 'reported' | 'confirmed' | null;
  now?: Date;
}): InvoiceLifecycleStatus {
  if (input.summary.totalCents > 0 && input.summary.paidCents >= input.summary.totalCents) {
    return 'paid';
  }
  if (input.reportStatus === 'reported') return 'payment-reported';
  if (!toDate(input.sentAt) && !toDate(input.firstViewedAt)) return 'draft';
  if (input.summary.remainingCents > 0 && isPastDueDate(input.dueDate, input.now)) {
    return 'overdue';
  }
  if (input.summary.paidCents > 0) return 'partial';
  if (toDate(input.firstViewedAt)) return 'viewed';
  if (toDate(input.sentAt)) return 'sent';
  return 'draft';
}
