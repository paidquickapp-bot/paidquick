// @polsia:user-owned — admin Pro trial report response contract.
import { z } from 'zod';

export const proTrialReportRowSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  startedAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  sendCount: z.number().int().nonnegative(),
  reminderCount: z.number().int().nonnegative(),
  convertedAt: z.string().datetime().nullable(),
  reachedSendCap: z.boolean(),
});

export const proTrialReportSchema = z.object({
  starts: z.number().int().nonnegative(),
  conversions: z.number().int().nonnegative(),
  conversionRatePercent: z.number().nonnegative(),
  reachedSendCap: z.number().int().nonnegative(),
  rows: z.array(proTrialReportRowSchema),
});

export type ProTrialReport = z.infer<typeof proTrialReportSchema>;
