// @polsia:user-owned — shared contract for the private admin signup report.

import { z } from 'zod';
import { reportDateRangeFieldsSchema, reportDateRangeSchema } from '@/lib/business/report-range';

export const signupReportQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    ...reportDateRangeFieldsSchema.shape,
  })
  .superRefine((value, context) => {
    const range = reportDateRangeSchema.safeParse({ start: value.start, end: value.end });
    if (!range.success) {
      for (const issue of range.error.issues) context.addIssue(issue);
    }
  });

export const signupPlanSchema = z.enum(['free', 'pro_trial', 'paying_pro', 'unavailable']);
export const accountMarketingConsentSchema = z.enum(['opted_in', 'opted_out', 'not_opted_in']);
export const signupAttributionSourceSchema = z.enum(['tiktok', 'meta', 'google']).nullable();
export const signupAccountSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  createdAt: z.string().datetime(),
  emailVerified: z.boolean(),
  attributionSource: signupAttributionSourceSchema,
  /** First-touch utm tags (source / medium / campaign · content · term · gclid). */
  attributionDetail: z.string().max(200).nullable().optional(),
  /** First known source, same rule as Event analytics "Funnel by source" (e.g. Google Ads). */
  firstTouchSource: z.string().max(80).nullable().optional(),
  /** utm_source / utm_medium / utm_campaign of that first touch. */
  firstTouchTags: z.string().max(200).nullable().optional(),
  plan: signupPlanSchema,
  billingPlan: z.string().min(1).nullable(),
  billingStatusReason: z.string().min(1).nullable(),
  pdfsUsedThisMonth: z.number().int().nonnegative(),
  marketingConsent: accountMarketingConsentSchema,
  marketingConsentAt: z.string().datetime().nullable(),
});

export const signupReportSchema = z.object({
  generatedAt: z.string().datetime(),
  period: z.object({
    today: z.string(),
    last7Days: z.string(),
    currentMonth: z.string(),
  }),
  range: z.object({ start: z.string().nullable(), end: z.string().nullable() }),
  totals: z.object({
    today: z.number().int().nonnegative(),
    last7Days: z.number().int().nonnegative(),
    currentMonth: z.number().int().nonnegative(),
    allTime: z.number().int().nonnegative(),
    verified: z.number().int().nonnegative(),
    unverified: z.number().int().nonnegative(),
    free: z.number().int().nonnegative(),
    proTrial: z.number().int().nonnegative(),
    payingPro: z.number().int().nonnegative(),
    billingUnavailable: z.number().int().nonnegative(),
  }),
  accounts: z.object({
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().positive(),
    items: z.array(signupAccountSchema),
  }),
});

export type SignupReport = z.infer<typeof signupReportSchema>;
export type SignupAccount = z.infer<typeof signupAccountSchema>;
