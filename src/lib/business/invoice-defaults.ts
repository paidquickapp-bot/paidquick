// @polsia:user-owned — pure invoice numbering and date-default helpers.

import { isValidTimeZone } from '@/lib/business/time-zones';

export const DEFAULT_INVOICE_DEFAULTS = {
  numberPrefix: 'INV',
  nextSequence: 1,
  estimateNumberPrefix: 'EST',
  estimateNextSequence: 1001,
  paymentTermsDays: 14,
  defaultNotes: '',
  timeZone: null,
  lateFeeEnabled: false,
  lateFeeDays: 7,
} as const;

export const INVOICE_TERM_OPTIONS = [
  { days: 0, label: 'Due on receipt' },
  { days: 7, label: 'Net 7' },
  { days: 15, label: 'Net 15' },
  { days: 30, label: 'Net 30' },
] as const;

export const DEFAULT_PAYMENT_TERMS_DAYS = DEFAULT_INVOICE_DEFAULTS.paymentTermsDays;

export function normalizePaymentTermsDays(value: unknown): number {
  return Number.isInteger(value) && (value as number) >= 0
    ? Math.min(value as number, 365)
    : DEFAULT_PAYMENT_TERMS_DAYS;
}

export function invoicePaymentTermsLabel(paymentTermsDays: number): string {
  const days = normalizePaymentTermsDays(paymentTermsDays);
  return (
    INVOICE_TERM_OPTIONS.find((option) => option.days === days)?.label ?? `Custom — ${days} days`
  );
}

export function paymentTermsDaysBetween(issueDate: string, dueDate: string): number | null {
  if (!isValidInvoiceDate(issueDate) || !isValidInvoiceDate(dueDate)) return null;
  const issue = new Date(`${issueDate}T00:00:00.000Z`).getTime();
  const due = new Date(`${dueDate}T00:00:00.000Z`).getTime();
  const days = Math.round((due - issue) / 86_400_000);
  return days >= 0 && days <= 365 ? days : null;
}

export type InvoiceDefaultsValues = {
  numberPrefix: string;
  nextSequence: number;
  estimateNumberPrefix: string;
  estimateNextSequence: number;
  paymentTermsDays: number;
  defaultNotes: string;
  timeZone: string | null;
  lateFeeEnabled: boolean;
  lateFeeDays: number;
};

export function normalizeInvoiceDefaults(
  values: Partial<InvoiceDefaultsValues> | null | undefined,
): InvoiceDefaultsValues {
  const prefix = values?.numberPrefix?.trim().toUpperCase();
  return {
    numberPrefix: prefix && /^[A-Z][A-Z0-9_-]*$/.test(prefix) ? prefix.slice(0, 16) : 'INV',
    nextSequence:
      Number.isSafeInteger(values?.nextSequence) && (values?.nextSequence ?? 0) >= 1
        ? Math.min(values?.nextSequence ?? 1, 2_000_000_000)
        : 1,
    estimateNumberPrefix: normalizeNumberPrefix(
      values?.estimateNumberPrefix,
      DEFAULT_INVOICE_DEFAULTS.estimateNumberPrefix,
    ),
    estimateNextSequence:
      Number.isSafeInteger(values?.estimateNextSequence) && (values?.estimateNextSequence ?? 0) >= 1
        ? Math.min(values?.estimateNextSequence ?? 1001, 2_000_000_000)
        : 1001,
    paymentTermsDays:
      Number.isInteger(values?.paymentTermsDays) && (values?.paymentTermsDays ?? -1) >= 0
        ? Math.min(values?.paymentTermsDays ?? 14, 365)
        : 14,
    defaultNotes:
      typeof values?.defaultNotes === 'string' ? values.defaultNotes.slice(0, 2_000) : '',
    timeZone:
      typeof values?.timeZone === 'string' && isValidTimeZone(values.timeZone.trim())
        ? values.timeZone.trim()
        : null,
    lateFeeEnabled: values?.lateFeeEnabled === true,
    lateFeeDays:
      Number.isInteger(values?.lateFeeDays) && (values?.lateFeeDays ?? 0) >= 1
        ? Math.min(values?.lateFeeDays ?? 7, 365)
        : 7,
  };
}

function normalizeNumberPrefix(value: unknown, fallback: string): string {
  const prefix = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return prefix && /^[A-Z][A-Z0-9_-]*$/.test(prefix) ? prefix.slice(0, 16) : fallback;
}

export function formatInvoiceNumber(prefix: string, sequence: number): string {
  const safePrefix = prefix.trim().toUpperCase() || 'INV';
  const safeSequence = Math.max(1, Math.floor(sequence));
  return `${safePrefix}-${String(safeSequence).padStart(3, '0')}`;
}

export function addInvoiceDays(dateOnly: string, days: number): string {
  const date = new Date(`${dateOnly}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return dateOnly;
  date.setUTCDate(date.getUTCDate() + Math.max(0, Math.floor(days)));
  return date.toISOString().slice(0, 10);
}

export function isValidInvoiceDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function resolveInvoiceDueDate(
  dueDate: string,
  issueDate: string,
  paymentTermsDays: number,
): string {
  return isValidInvoiceDate(dueDate) ? dueDate : addInvoiceDays(issueDate, paymentTermsDays);
}

export function dueDateForPaymentTerms(issueDate: string, paymentTermsDays: number): string {
  return addInvoiceDays(issueDate, normalizePaymentTermsDays(paymentTermsDays));
}

export function nextUnusedInvoiceSequence(
  prefix: string,
  existingNumbers: readonly string[],
  minimum = 1,
): number {
  const normalizedPrefix = prefix.trim().toUpperCase();
  let next = Math.max(1, Math.floor(minimum));
  const existing = new Set(existingNumbers.map((value) => value.trim().toUpperCase()));
  for (const invoiceNumber of existingNumbers) {
    const match = new RegExp(`^${escapeRegExp(normalizedPrefix)}-(\\d+)$`, 'i').exec(
      invoiceNumber.trim(),
    );
    if (match?.[1] && !isLegacyDateNumber(match[1])) {
      next = Math.max(next, Number(match[1]) + 1);
    }
  }
  while (existing.has(formatInvoiceNumber(normalizedPrefix, next))) next += 1;
  return next;
}

function isLegacyDateNumber(value: string): boolean {
  if (!/^\d{8}$/.test(value)) return false;
  const date = new Date(
    `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}T00:00:00.000Z`,
  );
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10).replaceAll('-', '') === value
  );
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
