// @polsia:user-owned — Pro invoice job-photo API contract (before/after photos on hosted invoices).
import { z } from 'zod';
import { expenseReceiptPayloadSchema } from '@/lib/contracts/expenses';

export const MAX_JOB_PHOTOS = 4;

export const jobPhotoLabelSchema = z.enum(['before', 'after']);

export const jobPhotoSchema = z.object({
  id: z.string().min(1),
  url: z.string().url(),
  label: jobPhotoLabelSchema.nullable(),
});

export const jobPhotoListResponseSchema = z.object({
  items: z.array(jobPhotoSchema).max(MAX_JOB_PHOTOS),
  max: z.number().int().positive(),
});

export const jobPhotoUploadRequestSchema = z
  .object({
    photo: expenseReceiptPayloadSchema,
    label: jobPhotoLabelSchema.nullable().optional(),
  })
  .strict();

export type JobPhoto = z.infer<typeof jobPhotoSchema>;
export type JobPhotoLabel = z.infer<typeof jobPhotoLabelSchema>;
export type JobPhotoListResponse = z.infer<typeof jobPhotoListResponseSchema>;

/** Normalizes a stored label to the public enum. */
export function toJobPhotoLabel(value: string | null | undefined): JobPhotoLabel | null {
  return value === 'before' || value === 'after' ? value : null;
}
