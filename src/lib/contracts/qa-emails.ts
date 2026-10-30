// @polsia:user-owned — typed API response for captured QA email messages.
import { z } from 'zod';

export const qaEmailLinkSchema = z.object({
  label: z.string(),
  url: z.string(),
});

export const qaEmailSchema = z.object({
  id: z.string(),
  recipient: z.string(),
  subject: z.string(),
  sentAt: z.string(),
  htmlBody: z.string(),
  textBody: z.string(),
  qaAccountKind: z.enum(['user', 'client']),
  links: z.array(qaEmailLinkSchema),
  pdfLinks: z.array(qaEmailLinkSchema),
});

export const qaEmailListSchema = z.object({
  items: z.array(qaEmailSchema),
  nextCursor: z.string().nullable(),
});

export type QaEmail = z.infer<typeof qaEmailSchema>;
export type QaEmailLink = z.infer<typeof qaEmailLinkSchema>;
