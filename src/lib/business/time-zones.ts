// @polsia:user-owned — timezone validation and calendar-date helpers.

export const DEFAULT_REMINDER_TIME_ZONE = 'America/New_York';

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function normalizeTimeZone(value?: string | null): string {
  const normalized = value?.trim();
  return normalized && isValidTimeZone(normalized) ? normalized : DEFAULT_REMINDER_TIME_ZONE;
}

export function dateInTimeZone(date: Date, timeZone?: string | null): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    calendar: 'iso8601',
    numberingSystem: 'latn',
    timeZone: normalizeTimeZone(timeZone),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = new Map(parts.map((part) => [part.type, part.value]));
  const year = values.get('year');
  const month = values.get('month');
  const day = values.get('day');
  if (!year || !month || !day) throw new Error('Unable to determine the local calendar date.');
  return `${year}-${month}-${day}`;
}
