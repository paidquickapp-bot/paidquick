// @polsia:user-owned — pure date and sequence rules for recurring invoices.

export type RecurringInterval =
  | { kind: 'weekly'; value: 1; unit: 'weeks' }
  | { kind: 'monthly'; value: 1; unit: 'months' }
  | { kind: 'custom'; value: number; unit: 'days' | 'weeks' | 'months' };

export const MAX_CUSTOM_INTERVAL = 365;
export const MAX_CATCH_UP_OCCURRENCES = 12;

export function isDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function utcDate(value: string): Date {
  if (!isDateOnly(value)) throw new Error('Use a valid date in YYYY-MM-DD format.');
  return new Date(`${value}T00:00:00.000Z`);
}

function dateValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

export function normalizeInterval(input: {
  kind: 'weekly' | 'monthly' | 'custom';
  value: number;
  unit: 'days' | 'weeks' | 'months';
}): RecurringInterval {
  if (input.kind === 'weekly') {
    if (input.value !== 1 || input.unit !== 'weeks')
      throw new Error('Weekly schedules use one week.');
    return input as RecurringInterval;
  }
  if (input.kind === 'monthly') {
    if (input.value !== 1 || input.unit !== 'months')
      throw new Error('Monthly schedules use one month.');
    return input as RecurringInterval;
  }
  if (!Number.isInteger(input.value) || input.value < 1 || input.value > MAX_CUSTOM_INTERVAL) {
    throw new Error(`Custom intervals must be between 1 and ${MAX_CUSTOM_INTERVAL}.`);
  }
  return input as RecurringInterval;
}

export function calculateNextIssueDate(
  issueDate: string,
  interval: RecurringInterval,
  monthlyAnchorDay = Number(issueDate.slice(8, 10)),
): string {
  const date = utcDate(issueDate);
  if (interval.unit === 'days') date.setUTCDate(date.getUTCDate() + interval.value);
  if (interval.unit === 'weeks') date.setUTCDate(date.getUTCDate() + interval.value * 7);
  if (interval.unit === 'months') {
    const targetMonth = date.getUTCMonth() + interval.value;
    const targetYear = date.getUTCFullYear() + Math.floor(targetMonth / 12);
    const normalizedMonth = targetMonth % 12;
    date.setUTCFullYear(targetYear, normalizedMonth, 1);
    date.setUTCDate(Math.min(monthlyAnchorDay, daysInMonth(targetYear, normalizedMonth)));
  }
  return dateValue(date);
}

export function calculateDueDate(issueDate: string, offsetDays: number): string {
  const date = utcDate(issueDate);
  if (!Number.isInteger(offsetDays) || offsetDays < 0) {
    throw new Error('Due-date offset must be zero or more days.');
  }
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return dateValue(date);
}

export function dueDateOffset(issueDate: string, dueDate: string): number {
  const issue = utcDate(issueDate);
  const due = utcDate(dueDate);
  const offset = Math.round((due.getTime() - issue.getTime()) / 86_400_000);
  if (offset < 0) throw new Error('Due date cannot be before the issue date.');
  return offset;
}

export function invoiceNumberForSequence(prefix: string, sequence: number): string {
  if (!Number.isInteger(sequence) || sequence < 1)
    throw new Error('Invoice sequence must be positive.');
  return `${prefix.trim() || 'RET'}-${String(sequence).padStart(3, '0')}`;
}

export function dueOccurrences(
  firstDate: string,
  interval: RecurringInterval,
  today: string,
  anchorDay: number,
  limit = MAX_CATCH_UP_OCCURRENCES,
): string[] {
  if (!isDateOnly(today) || firstDate > today) return [];
  const result: string[] = [];
  let next = firstDate;
  while (next <= today && result.length < limit) {
    result.push(next);
    next = calculateNextIssueDate(next, interval, anchorDay);
  }
  return result;
}

export function intervalLabel(interval: RecurringInterval): string {
  if (interval.kind === 'weekly') return 'Weekly';
  if (interval.kind === 'monthly') return 'Monthly';
  return `Every ${interval.value} ${interval.unit}`;
}

export function statusLabel(status: string): string {
  return status === 'active' ? 'Active' : status === 'paused' ? 'Paused' : 'Stopped';
}

export function actionLabel(action: 'pause' | 'resume' | 'stop'): string {
  return action === 'pause'
    ? 'Pause schedule'
    : action === 'resume'
      ? 'Resume schedule'
      : 'Stop schedule';
}
