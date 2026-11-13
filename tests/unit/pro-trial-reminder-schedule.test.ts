// @polsia:user-owned — trial lifecycle email timing for 7-day and 14-day trials.
import { describe, expect, it } from 'vitest';
import {
  isTrialReminderDue,
  isTrialReminderStale,
  type ProTrialReminderKind,
} from '@/lib/business/pro-trial-reminder-schedule';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const start = new Date('2026-11-01T15:20:00.000Z');

function trial(days: number) {
  return { startedAt: start, endsAt: new Date(start.getTime() + days * DAY) };
}

/** Simulates the hourly job and returns the first hour (since start) each email becomes due. */
function firstDueHours(days: number): Record<ProTrialReminderKind, number | null> {
  const timing = trial(days);
  const result: Record<ProTrialReminderKind, number | null> = {
    day_1: null,
    day_3: null,
    day_5: null,
    day_7: null,
    ends_in_3_days: null,
    ends_in_2_days: null,
  };
  for (let hour = 0; hour <= (days + 3) * 24; hour += 1) {
    const now = new Date(start.getTime() + hour * HOUR + 5 * 60 * 1000);
    for (const kind of Object.keys(result) as ProTrialReminderKind[]) {
      if (result[kind] === null && isTrialReminderDue(kind, timing, now)) result[kind] = hour;
    }
  }
  return result;
}

describe('Pro trial email schedule', () => {
  it('sends day 1, day 3, ends-tomorrow, and ended emails in order for a 7-day trial', () => {
    expect(firstDueHours(7)).toEqual({
      day_1: 24,
      day_3: 72,
      ends_in_3_days: 96,
      ends_in_2_days: 120,
      day_5: 144,
      day_7: 168,
    });
  });

  it('times the ends-tomorrow and ended emails to the end of a 14-day referred trial', () => {
    expect(firstDueHours(14)).toEqual({
      day_1: 24,
      day_3: 72,
      ends_in_3_days: 264,
      ends_in_2_days: 288,
      day_5: 312,
      day_7: 336,
    });
  });

  it('sends ends-tomorrow only in the final 24 hours', () => {
    const timing = trial(7);
    expect(isTrialReminderDue('day_5', timing, new Date(timing.endsAt.getTime() - 25 * HOUR))).toBe(
      false,
    );
    expect(isTrialReminderDue('day_5', timing, new Date(timing.endsAt.getTime() - 23 * HOUR))).toBe(
      true,
    );
    expect(isTrialReminderDue('day_5', timing, new Date(timing.endsAt.getTime() + HOUR))).toBe(
      false,
    );
  });

  it('treats queued in-trial emails as stale once the trial has ended', () => {
    const timing = trial(7);
    const afterEnd = new Date(timing.endsAt.getTime() + HOUR);
    const beforeEnd = new Date(timing.endsAt.getTime() - HOUR);
    expect(isTrialReminderStale('day_5', timing, afterEnd)).toBe(true);
    expect(isTrialReminderStale('day_1', timing, afterEnd)).toBe(true);
    expect(isTrialReminderStale('day_5', timing, beforeEnd)).toBe(false);
    expect(isTrialReminderStale('day_7', timing, afterEnd)).toBe(false);
  });
});
