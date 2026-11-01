// @polsia:user-owned — "Refer & Earn" API contracts shared by route handlers and client pages.

import { z } from 'zod';

export const referralStatsSchema = z.object({
  clicks: z.number().int(),
  signups: z.number().int(),
  onTrial: z.number().int(),
  paying: z.number().int(),
  earnedThisMonthCents: z.number().int(),
  pendingCents: z.number().int(),
  availableCents: z.number().int(),
  paidOutCents: z.number().int(),
});

export const referralPayoutStatusSchema = z.object({
  preferredMethod: z.enum(['cash', 'credit']),
  hasStripeAccount: z.boolean(),
  detailsSubmitted: z.boolean(),
  payoutsEnabled: z.boolean(),
  /** True when Stripe Connect is not enabled on the platform yet. */
  cashPayoutsPending: z.boolean(),
  lastPayout: z
    .object({
      periodKey: z.string(),
      method: z.enum(['stripe', 'credit']),
      amountCents: z.number().int(),
      creditCents: z.number().int().nullable(),
      status: z.string(),
      createdAt: z.string().datetime(),
    })
    .nullable(),
});

export const referredPersonStatusSchema = z.enum([
  'free',
  'trial',
  'paying_monthly',
  'paying_yearly',
  'stopped',
]);

/** One person a member referred, as the member sees them (first name + last initial). */
export const referredPersonSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  joinedAt: z.string().datetime(),
  status: referredPersonStatusSchema,
  trialEndsAt: z.string().datetime().nullable(),
  lastPaymentAt: z.string().datetime().nullable(),
  earnedCents: z.number().int(),
});

export const referralDashboardResponseSchema = z.object({
  code: z.string(),
  link: z.string().url(),
  language: z.enum(['en', 'es']),
  stats: referralStatsSchema,
  people: z.array(referredPersonSchema),
  payout: referralPayoutStatusSchema,
});

export const referralSettingsRequestSchema = z
  .object({
    preferredMethod: z.enum(['cash', 'credit']).optional(),
    language: z.enum(['en', 'es']).optional(),
  })
  .refine((value) => value.preferredMethod !== undefined || value.language !== undefined, {
    message: 'Nothing to update.',
  });

export const referralConnectResponseSchema = z.object({ url: z.string().url() });

export const adminReferrerRowSchema = z.object({
  userId: z.string(),
  email: z.string(),
  code: z.string().nullable(),
  referrals: z.number().int(),
  paying: z.number().int(),
  earnedCents: z.number().int(),
  pendingCents: z.number().int(),
  availableCents: z.number().int(),
  paidCents: z.number().int(),
  payoutMethod: z.enum(['cash', 'credit']),
  payoutStatus: z.string(),
  people: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      email: z.string(),
      joinedAt: z.string().datetime(),
      status: referredPersonStatusSchema,
      trialEndsAt: z.string().datetime().nullable(),
      lastPaymentAt: z.string().datetime().nullable(),
      earnedCents: z.number().int(),
    }),
  ),
});

export const adminReferralEarningSchema = z.object({
  id: z.string(),
  referrerEmail: z.string(),
  referredEmail: z.string(),
  kind: z.string(),
  amountCents: z.number().int(),
  status: z.string(),
  occurredAt: z.string().datetime(),
  availableAt: z.string().datetime(),
  voidReason: z.string().nullable(),
});

export const adminReferralPayoutSchema = z.object({
  id: z.string(),
  email: z.string(),
  periodKey: z.string(),
  method: z.string(),
  amountCents: z.number().int(),
  creditCents: z.number().int().nullable(),
  status: z.string(),
  error: z.string().nullable(),
  createdAt: z.string().datetime(),
});

export const adminReferralReportSchema = z.object({
  referrers: z.array(adminReferrerRowSchema),
  earnings: z.array(adminReferralEarningSchema),
  payouts: z.array(adminReferralPayoutSchema),
});

export const adminReferralPayoutRunResponseSchema = z.object({
  periodKey: z.string(),
  paid: z.number().int(),
  failed: z.number().int(),
  skipped: z.number().int(),
  errors: z.array(z.string()),
});

export type ReferredPersonStatus = z.infer<typeof referredPersonStatusSchema>;
export type ReferredPersonView = z.infer<typeof referredPersonSchema>;
export type ReferralDashboardResponse = z.infer<typeof referralDashboardResponseSchema>;
export type AdminReferralReport = z.infer<typeof adminReferralReportSchema>;
export type AdminReferralPayoutRunResponse = z.infer<typeof adminReferralPayoutRunResponseSchema>;
