// @polsia:user-owned — shared Pro trial screening and usage contracts.

import { z } from 'zod';

export const TRIAL_SEND_CAP_MESSAGE =
  "You've used your 10 trial client emails. Pick a plan to keep sending. You can still resend anything you already sent.";
export const TRIAL_EMAIL_VERIFICATION_MESSAGE =
  'Verify your email address before sending to a client.';

export const trialSignalValuesSchema = z.object({
  paymentHandle: z.string().trim().max(200).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  businessName: z.string().trim().max(120).optional().default(''),
});

export const trialEligibilityRequestSchema = trialSignalValuesSchema.extend({
  email: z.string().trim().email(),
});

export const trialEligibilityResponseSchema = z.object({
  status: z.enum(['eligible', 'repeat_trial', 'disposable_email']),
  message: z.string().optional(),
});

export const trialStartResponseSchema = z.object({
  status: z.string(),
  active: z.boolean(),
  trialEndsAt: z.string().nullable().optional(),
  trialFlagged: z.boolean().optional(),
  message: z.string().optional(),
  trialMessage: z.string().optional(),
});

export const trialDashboardResponseSchema = z.object({
  trialExists: z.boolean(),
  active: z.boolean(),
  paid: z.boolean(),
  trialEndsAt: z.string().nullable(),
  daysLeft: z.number().int().nonnegative(),
  sendCount: z.number().int().nonnegative(),
  sendsLeft: z.number().int().nonnegative(),
  reminderCount: z.number().int().nonnegative(),
  remindersLeft: z.number().int().nonnegative(),
  pausedReminders: z.number().int().nonnegative(),
  checklist: z.object({
    paymentApp: z.boolean(),
    client: z.boolean(),
    estimate: z.boolean(),
  }),
});

export type TrialSignalValues = z.infer<typeof trialSignalValuesSchema>;
export type TrialDashboardResponse = z.infer<typeof trialDashboardResponseSchema>;
