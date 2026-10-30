// @polsia:user-owned — validated inclusive UTC date filters shared by admin reports and exports.

import { z } from 'zod';

export const utcDateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date in YYYY-MM-DD format.')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Use a real calendar date.');

export const reportDateRangeFieldsSchema = z.object({
  start: utcDateStringSchema.optional(),
  end: utcDateStringSchema.optional(),
});

export const reportDateRangeSchema = reportDateRangeFieldsSchema.superRefine((value, context) => {
  if (Boolean(value.start) !== Boolean(value.end)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['end'],
      message: 'Provide both a UTC start and end date.',
    });
    return;
  }
  if (value.start && value.end && value.start > value.end) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['end'],
      message: 'The end date must be on or after the start date.',
    });
  }
});

export type ReportDateRangeInput = z.infer<typeof reportDateRangeSchema>;

export type ReportDateRange = {
  start: string | null;
  end: string | null;
  startAt: Date | null;
  endExclusive: Date | null;
};

export function resolveReportDateRange(input: ReportDateRangeInput): ReportDateRange {
  if (!input.start || !input.end) {
    return { start: null, end: null, startAt: null, endExclusive: null };
  }
  const startAt = new Date(`${input.start}T00:00:00.000Z`);
  const endExclusive = new Date(`${input.end}T00:00:00.000Z`);
  endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
  return { start: input.start, end: input.end, startAt, endExclusive };
}

export function reportDateRangeLabel(range: Pick<ReportDateRange, 'start' | 'end'>): string {
  return range.start && range.end
    ? `${range.start} through ${range.end} UTC`
    : 'All available dates';
}
