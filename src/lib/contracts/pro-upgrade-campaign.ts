// @polsia:user-owned — REST contract for the private Pro upgrade campaign.
import { z } from 'zod';

export const campaignPlanSchema = z.enum(['free', 'pro_trial', 'paying_pro', 'unavailable']);
export const campaignSourceSchema = z.enum(['guest', 'signed_in', 'guest_and_signed_in']);
export const campaignConsentStateSchema = z.enum([
  'affirmative_guest',
  'affirmative_account',
  'missing',
  'unsubscribed',
]);
export const campaignRecipientStatusSchema = z.enum([
  'eligible',
  'excluded',
  'suppressed',
  'sending',
  'sent',
  'failed',
]);

const usageSchema = z.object({
  limit: z.number().int().positive(),
  guest: z.object({
    used: z.number().int().nonnegative(),
    reserved: z.number().int().nonnegative(),
  }),
  signedIn: z.array(
    z.object({
      userId: z.string().min(1),
      used: z.number().int().nonnegative(),
      reserved: z.number().int().nonnegative(),
    }),
  ),
});

export const campaignRecipientSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  source: campaignSourceSchema,
  plan: campaignPlanSchema,
  pdfUsage: usageSchema,
  affirmativeConsent: z.boolean(),
  consentState: campaignConsentStateSchema,
  unsubscribed: z.boolean(),
  eligible: z.boolean(),
  exclusionReason: z.string().nullable(),
  status: campaignRecipientStatusSchema,
  resultReason: z.string().nullable(),
  sentAt: z.string().datetime().nullable(),
});

export const campaignSummarySchema = z.object({
  total: z.number().int().nonnegative(),
  eligible: z.number().int().nonnegative(),
  excluded: z.number().int().nonnegative(),
  suppressed: z.number().int().nonnegative(),
  sent: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
});

export const proUpgradeCampaignSchema = z.object({
  campaignId: z.string().min(1),
  status: z.enum(['preview', 'sending', 'completed']),
  previewedAt: z.string().datetime(),
  reviewedAt: z.string().datetime().nullable(),
  completedAt: z.string().datetime().nullable(),
  recipients: z.array(campaignRecipientSchema),
  summary: campaignSummarySchema,
});

export const campaignSendRequestSchema = z.object({
  campaignId: z.string().min(1),
  reviewed: z.literal(true),
});

export type CampaignRecipient = z.infer<typeof campaignRecipientSchema>;
export type ProUpgradeCampaign = z.infer<typeof proUpgradeCampaignSchema>;
