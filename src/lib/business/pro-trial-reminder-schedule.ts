// @polsia:user-owned — when each Pro trial lifecycle email is due (pure, unit tested).
//
// The hourly job (jobs/send-pro-trial-reminders.ts) enqueues one ProTrialReminder row per
// (trial, kind); the @@unique([trialId, kind]) constraint plus `sentAt` make each email go out
// once. Windows are keyed to the trial's own start and end dates, so 7-day trials and 14-day
// referred trials (REFERRED_TRIAL_DAYS) both get every email at the right moment:
//   day_1 — about one day after the trial starts: how to send your first invoice link.
//   day_3 — about three days in: how tap-to-pay buttons work / add your Venmo, Cash App handles.
//   ends_in_3_days — 2 to 3 days before the trial ends: "your trial ends in 3 days".
//   ends_in_2_days — 1 to 2 days before the trial ends: "your trial ends in 2 days".
//   day_5 — kind name kept for the existing enum; now sent in the last 24 hours before the trial
//           ends: "your trial ends tomorrow", with $5/month or $39/year.
//   The last three emails are the "last 3 days" countdown William asked for on Nov 13, 2026.
//   day_7 — after the trial has ended.

/** Mirrors the Prisma `ProTrialReminderKind` enum (prisma/schema/pro-trial.prisma). */
export type ProTrialReminderKind =
  | 'day_1'
  | 'day_3'
  | 'day_5'
  | 'day_7'
  | 'ends_in_3_days'
  | 'ends_in_2_days';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export type TrialReminderTiming = { startedAt: Date; endsAt: Date };

/** Inclusive-exclusive ranges matching the Prisma `where` filters the job uses. */
export function trialReminderWindows(now: Date) {
  const ago = (days: number) => new Date(now.getTime() - days * DAY_MS);
  const ahead = (days: number) => new Date(now.getTime() + days * DAY_MS);
  return {
    day_1: { startedAt: { gt: ago(2), lte: ago(1) }, endsAt: { gt: now } },
    day_3: { startedAt: { gt: ago(4), lte: ago(3) }, endsAt: { gt: now } },
    // "Ends tomorrow": the final 24 hours (day 6 of 7, day 13 of 14). The start guard is the
    // one the earlier "two days left" email used; it never delays a 7- or 14-day trial.
    day_5: {
      startedAt: { lte: ago(5) },
      endsAt: { gt: now, lte: new Date(now.getTime() + DAY_MS) },
    },
    day_7: { startedAt: { lte: ago(7) }, endsAt: { lte: now } },
    // Countdown before "ends tomorrow": 4 and 5 days into a 7-day trial (11 and 12 of 14).
    // The start guard keeps them after the day-3 email.
    ends_in_3_days: { startedAt: { lte: ago(4) }, endsAt: { gt: ahead(2), lte: ahead(3) } },
    ends_in_2_days: { startedAt: { lte: ago(4) }, endsAt: { gt: ahead(1), lte: ahead(2) } },
  } as const satisfies Record<ProTrialReminderKind, unknown>;
}

type Range = { gt?: Date; lte?: Date };

function inRange(value: Date, range: Range): boolean {
  if (range.gt && !(value > range.gt)) return false;
  if (range.lte && !(value <= range.lte)) return false;
  return true;
}

/** Same rule as the Prisma filter, for tests and for the send-time staleness check. */
export function isTrialReminderDue(
  kind: ProTrialReminderKind,
  trial: TrialReminderTiming,
  now: Date,
): boolean {
  const window = trialReminderWindows(now)[kind];
  return inRange(trial.startedAt, window.startedAt) && inRange(trial.endsAt, window.endsAt);
}

/**
 * True when a queued email no longer makes sense to send (for example, a retried "trial ends
 * tomorrow" email after the trial already ended). The job marks those handled without sending.
 */
export function isTrialReminderStale(
  kind: ProTrialReminderKind,
  trial: TrialReminderTiming,
  now: Date,
): boolean {
  if (kind === 'day_7') return false;
  return trial.endsAt.getTime() <= now.getTime();
}
