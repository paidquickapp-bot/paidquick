// @polsia:user-owned — shared REST contracts for the Pro purchase flow.

import { z } from 'zod';

export const proPlanKeySchema = z.enum(['monthly', 'annual']);

// `plan` alone sets the price: monthly is the $5/month subscription, annual the $39
// one-time prepaid year. `holidayDeal` is accepted (and ignored) so older clients keep
// working. `continueHolidayAnnual` marks a checkout from someone who already has a
// prepaid year (buying the next year, or switching to monthly when it ends).
export const proCheckoutRequestSchema = z
  .object({
    plan: proPlanKeySchema.default('monthly'),
    holidayDeal: z.boolean().default(false),
    continueHolidayAnnual: z.boolean().default(false),
  })
  .strict();

export const proCheckoutResponseSchema = z.object({
  url: z.string().url(),
});

export const proPortalResponseSchema = z.object({
  url: z.string().url(),
});

export const proAccessSchema = z.object({
  active: z.boolean(),
  status: z.string().optional(),
  plan: z.string().optional(),
  monthlyAmount: z.number().optional(),
  currentPeriodEnd: z.string().nullable().optional(),
  trialEndsAt: z.string().nullable().optional(),
  proAccessEndsAt: z.string().nullable().optional(),
  trialEligible: z.boolean().optional(),
  trialFlagged: z.boolean().optional(),
  trialMessage: z.string().optional(),
});

export const proStatusResponseSchema = proAccessSchema;

export const proVerifyResponseSchema = proAccessSchema.extend({
  state: z.enum(['pending', 'confirmed', 'inactive']),
});

export const proSessionIdSchema = z.object({
  session_id: z.string().min(1, 'session_id is required'),
});

export type ProAccess = z.infer<typeof proAccessSchema>;
export type ProCheckoutRequest = z.infer<typeof proCheckoutRequestSchema>;
export type ProPortalResponse = z.infer<typeof proPortalResponseSchema>;
export type ProVerifyResponse = z.infer<typeof proVerifyResponseSchema>;
