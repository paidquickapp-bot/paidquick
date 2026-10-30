// @polsia:user-owned — admin contract for editable report email exclusions.

import { z } from 'zod';

export const reportExclusionEmailSchema = z
  .string()
  .trim()
  .max(320)
  .refine(
    (value) =>
      value.toLowerCase() === '*@example.invalid' || z.string().email().safeParse(value).success,
    'Enter an email address or *@example.invalid.',
  )
  .transform((value) => value.toLowerCase());

export const reportExclusionItemSchema = z.object({
  email: z.string().min(1).max(320),
  isDefault: z.boolean(),
});

export const reportExclusionListSchema = z.object({
  items: z.array(reportExclusionItemSchema),
});

export const reportExclusionMutationSchema = z.object({
  email: reportExclusionEmailSchema,
});

export const reportExclusionMutationResponseSchema = z.object({
  item: reportExclusionItemSchema,
});

export const reportExclusionRemovalResponseSchema = z.object({
  removed: z.literal(true),
  email: z.string().min(1).max(320),
});

export type ReportExclusionItem = z.infer<typeof reportExclusionItemSchema>;
export type ReportExclusionList = z.infer<typeof reportExclusionListSchema>;
