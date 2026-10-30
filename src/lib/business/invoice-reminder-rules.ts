// @polsia:user-owned — reminder date and template rules.

import { isValidDateOnly } from '@/lib/business/invoice-status';
import { DEFAULT_REMINDER_TIME_ZONE, dateInTimeZone } from '@/lib/business/time-zones';
import type {
  InvoiceReminderKind,
  InvoiceReminderSettingsPayload,
} from '@/lib/contracts/invoice-reminders';

export { DEFAULT_REMINDER_TIME_ZONE };

export const REMINDER_OCCURRENCES: ReadonlyArray<{
  kind: InvoiceReminderKind;
  daysFromDue: number;
  enabledKey: keyof InvoiceReminderSettingsPayload;
}> = [
  { kind: 'before_due_3', daysFromDue: -3, enabledKey: 'threeDaysBeforeEnabled' },
  { kind: 'due', daysFromDue: 0, enabledKey: 'dueDateEnabled' },
  { kind: 'overdue_3', daysFromDue: 3, enabledKey: 'overdueThreeDaysEnabled' },
  { kind: 'overdue_7', daysFromDue: 7, enabledKey: 'overdueSevenDaysEnabled' },
  { kind: 'overdue_14', daysFromDue: 14, enabledKey: 'overdueFourteenDaysEnabled' },
];

export const DEFAULT_REMINDER_SUBJECT = 'Reminder: invoice {{invoiceNumber}} is due {{dueDate}}';
export const DEFAULT_REMINDER_BODY =
  'This is a friendly reminder about invoice {{invoiceNumber}} for {{amount}}, due {{dueDate}}.';

export function addUtcDays(dateOnly: string, days: number): string | null {
  if (!isValidDateOnly(dateOnly)) return null;
  const date = new Date(`${dateOnly}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function extractDueDate(
  meta: Array<{ label: string; value: string }> | undefined,
): string | null {
  const value = meta?.find((row) => row.label.toLowerCase() === 'due date')?.value.trim();
  return value && isValidDateOnly(value) ? value : null;
}

export function calculateReminderDates(
  dueDate: string,
): Record<InvoiceReminderKind, string> | null {
  if (!isValidDateOnly(dueDate)) return null;
  const entries = REMINDER_OCCURRENCES.map(
    (occurrence) => [occurrence.kind, addUtcDays(dueDate, occurrence.daysFromDue)] as const,
  );
  if (entries.some(([, date]) => date === null)) return null;
  return Object.fromEntries(entries) as Record<InvoiceReminderKind, string>;
}

export function isReminderEnabled(
  settings: Pick<InvoiceReminderSettingsPayload, 'paused'> &
    Partial<Omit<InvoiceReminderSettingsPayload, 'paused'>>,
  kind: InvoiceReminderKind,
): boolean {
  if (settings.paused) return false;
  const occurrence = REMINDER_OCCURRENCES.find((item) => item.kind === kind);
  return occurrence ? settings[occurrence.enabledKey] === true : false;
}

export function dueReminderKinds(
  dueDate: string,
  settings: Pick<InvoiceReminderSettingsPayload, 'paused'> &
    Partial<Omit<InvoiceReminderSettingsPayload, 'paused'>>,
  now = new Date(),
  timeZone = DEFAULT_REMINDER_TIME_ZONE,
): InvoiceReminderKind[] {
  const dates = calculateReminderDates(dueDate);
  if (!dates || settings.paused) return [];
  const today = dateInTimeZone(now, timeZone);
  return REMINDER_OCCURRENCES.filter(
    (occurrence) => isReminderEnabled(settings, occurrence.kind) && dates[occurrence.kind] <= today,
  ).map((occurrence) => occurrence.kind);
}

export function substituteReminderPlaceholders(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(/{{([a-zA-Z]+)}}/g, (match, key: string) => values[key] ?? match);
}

export function reminderIsEligible(input: {
  sentAt: Date | string | null | undefined;
  totalCents: number;
  paidCents: number;
  paused: boolean;
  enabled: boolean;
}): boolean {
  if (!input.sentAt || input.totalCents <= 0 || input.paidCents >= input.totalCents) return false;
  return !input.paused && input.enabled;
}
