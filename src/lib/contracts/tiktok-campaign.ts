// @polsia:user-owned — private TikTok campaign reporting contract.

import { z } from 'zod';

export const tiktokCampaignReportSchema = z.object({
  range: z.object({
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    timeZone: z.literal('UTC'),
  }),
  visits: z.number().int().nonnegative(),
  signups: z.number().int().nonnegative(),
  trialStarts: z.number().int().nonnegative(),
  paidConversions: z.number().int().nonnegative(),
});

export type TikTokCampaignReport = z.infer<typeof tiktokCampaignReportSchema>;
