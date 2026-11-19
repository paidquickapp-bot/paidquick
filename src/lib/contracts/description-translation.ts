// @polsia:user-owned — request/response contract for translating invoice line descriptions.
import { z } from 'zod';

/** Free translations per visitor per Eastern-time day (William, Nov 19 2026). */
export const FREE_TRANSLATIONS_PER_DAY = 3;
export const MAX_TRANSLATION_LINES = 20;
export const MAX_TRANSLATION_LINE_LENGTH = 300;

export const descriptionTranslationRequestSchema = z.object({
  lines: z
    .array(z.string().trim().min(1).max(MAX_TRANSLATION_LINE_LENGTH))
    .min(1)
    .max(MAX_TRANSLATION_LINES),
  from: z.enum(['en', 'es']),
  to: z.enum(['en', 'es']),
});

export const descriptionTranslationResponseSchema = z.object({
  translations: z.array(z.string()),
  remaining: z.number().int().nonnegative(),
});

export const descriptionTranslationStatusSchema = z.object({
  available: z.boolean(),
  remaining: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
});

export type DescriptionTranslationRequest = z.infer<typeof descriptionTranslationRequestSchema>;
export type DescriptionTranslationResponse = z.infer<typeof descriptionTranslationResponseSchema>;
export type DescriptionTranslationStatus = z.infer<typeof descriptionTranslationStatusSchema>;
