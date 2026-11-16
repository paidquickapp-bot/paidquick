// @polsia:user-owned — Admin reports count days in Eastern time (PaidQuick's reporting window is ET).

export const REPORT_TIME_ZONE = 'America/New_York';

const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: REPORT_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const partsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: REPORT_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** YYYY-MM-DD of the Eastern-time calendar day that contains `date`. */
export function easternDateKey(date: Date): string {
  return dateKeyFormatter.format(date);
}

/** Adds whole calendar days to a YYYY-MM-DD key (pure date math, no time zone). */
export function addDaysToDateKey(key: string, days: number): string {
  const date = new Date(`${key}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Minutes Eastern time is behind UTC at `date` (300 in winter EST, 240 in summer EDT). */
function easternOffsetMinutes(date: Date): number {
  const parts = Object.fromEntries(
    partsFormatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return Math.round((date.getTime() - asUtc) / 60_000);
}

/** The instant Eastern-time midnight starts on the YYYY-MM-DD day `key` (DST-aware). */
export function easternDayStart(key: string): Date {
  const utcMidnight = new Date(`${key}T00:00:00.000Z`);
  const guess = new Date(utcMidnight.getTime() + easternOffsetMinutes(utcMidnight) * 60_000);
  // Re-check at the guessed instant in case a DST change falls between the two.
  return new Date(utcMidnight.getTime() + easternOffsetMinutes(guess) * 60_000);
}
