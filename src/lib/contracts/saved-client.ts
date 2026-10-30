// @polsia:user-owned — shared contract for private saved-client CRUD.

import { z } from 'zod';
import { documentLanguageSchema } from '@/lib/contracts/document-language';

const optionalText = (label: string, max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
    z.string().trim().max(max, `${label} is too long`).nullable().optional(),
  );

export const savedClientCreateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120, 'Name is too long'),
  company: optionalText('Company', 160),
  email: optionalText('Email', 254).refine(
    (value) => value === undefined || value === null || z.string().email().safeParse(value).success,
    'Enter a valid email address',
  ),
  phone: optionalText('Phone', 40),
  language: documentLanguageSchema.default('en'),
});

export const savedClientUpdateSchema = savedClientCreateSchema.partial();

export const savedClientItemSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  company: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  language: documentLanguageSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const savedClientListSchema = z.object({
  items: z.array(savedClientItemSchema),
});

export const savedClientMutationResponseSchema = z.object({
  item: savedClientItemSchema,
});

export const savedClientDeleteResponseSchema = z.object({
  ok: z.literal(true),
});

export const savedClientErrorResponseSchema = z.object({
  errors: z.record(z.string()),
});

export type SavedClientCreate = z.infer<typeof savedClientCreateSchema>;
export type SavedClientItem = z.infer<typeof savedClientItemSchema>;
export type SavedClientList = z.infer<typeof savedClientListSchema>;
export type SavedClientUpdate = z.infer<typeof savedClientUpdateSchema>;
