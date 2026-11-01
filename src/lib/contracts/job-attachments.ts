// @polsia:user-owned — Pro job photos + file attachments (permits, receipts) API contract.
import { z } from 'zod';

/** Photos and files together, per invoice or estimate. */
export const MAX_JOB_ATTACHMENTS = 10;
export const MAX_JOB_ATTACHMENT_CAPTION = 120;
/** Raw file size limit (base64 adds about a third on the wire). */
export const MAX_JOB_ATTACHMENT_BYTES = 8 * 1024 * 1024;

export const jobAttachmentKindSchema = z.enum(['photo', 'file']);
export const jobAttachmentLabelSchema = z.enum(['before', 'after']);

export const jobAttachmentTargetSchema = z.object({
  type: z.enum(['draft', 'estimate', 'invoice']),
  id: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/, 'Invalid id.'),
});

export const jobAttachmentSchema = z.object({
  id: z.string().min(1),
  kind: jobAttachmentKindSchema,
  url: z.string().url(),
  label: jobAttachmentLabelSchema.nullable(),
  caption: z.string().nullable(),
  fileName: z.string().nullable(),
  sizeBytes: z.number().int().nullable(),
});

export const jobAttachmentListResponseSchema = z.object({
  items: z.array(jobAttachmentSchema),
  max: z.number().int().positive(),
});

const base64 = z
  .string()
  .regex(/^[A-Za-z0-9+/]*={0,2}$/, 'File data is invalid.')
  .max(12_000_000);

export const jobAttachmentUploadRequestSchema = z
  .object({
    target: jobAttachmentTargetSchema,
    kind: jobAttachmentKindSchema,
    file: z.object({
      fileName: z.string().trim().min(1).max(255),
      mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
      data: base64,
    }),
    label: jobAttachmentLabelSchema.nullable().optional(),
    caption: z.string().trim().max(MAX_JOB_ATTACHMENT_CAPTION).nullable().optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.kind === 'file'
        ? value.file.mimeType === 'application/pdf'
        : value.file.mimeType !== 'application/pdf',
    { message: 'Photos must be images and files must be PDFs.', path: ['file', 'mimeType'] },
  );

export const jobAttachmentUpdateRequestSchema = z
  .object({
    caption: z.string().trim().max(MAX_JOB_ATTACHMENT_CAPTION).nullable().optional(),
    label: jobAttachmentLabelSchema.nullable().optional(),
  })
  .strict();

export const jobAttachmentItemResponseSchema = z.object({ item: jobAttachmentSchema });

export type JobAttachment = z.infer<typeof jobAttachmentSchema>;
export type JobAttachmentKind = z.infer<typeof jobAttachmentKindSchema>;
export type JobAttachmentLabel = z.infer<typeof jobAttachmentLabelSchema>;
export type JobAttachmentTarget = z.infer<typeof jobAttachmentTargetSchema>;

export function toJobAttachmentLabel(value: string | null | undefined): JobAttachmentLabel | null {
  return value === 'before' || value === 'after' ? value : null;
}
