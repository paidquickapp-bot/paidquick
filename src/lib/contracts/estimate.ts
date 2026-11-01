// @polsia:user-owned — typed REST contract for estimates and public approval.
import { z } from 'zod';
import { documentLanguageSchema } from '@/lib/contracts/document-language';
import { invoiceDraftSchema, invoiceTemplateSchema } from '@/lib/contracts/hosted-invoice';
import {
  paymentMethodKeySchema,
  paymentMethodOptionSchema,
} from '@/lib/contracts/invoice-payments';
import { jobAttachmentSchema } from '@/lib/contracts/job-attachments';
import { documentSpecSchema } from '@/lib/pdf/schema';

export const estimateStatusSchema = z.enum([
  'draft',
  'sent',
  'accepted',
  'rejected',
  'cancelled',
  'converted',
]);
export const estimatePaymentStatusSchema = z.enum(['pending', 'succeeded', 'failed']);
export const estimateDepositReportStatusSchema = z.enum(['reported', 'confirmed', 'rejected']);
export const estimateDepositReportSchema = z.object({
  id: z.string().min(1),
  estimateId: z.string().min(1),
  reportedAmountCents: z.number().int().positive(),
  method: paymentMethodKeySchema,
  note: z.string().nullable(),
  status: estimateDepositReportStatusSchema,
  reportedAt: z.string().datetime(),
  confirmedAt: z.string().datetime().nullable(),
});
export const estimateDepositPaymentSchema = z.object({
  methods: z.array(paymentMethodOptionSchema),
  report: estimateDepositReportSchema.nullable(),
});
export const estimateDepositReportRequestSchema = z.object({
  amountCents: z.number().int().min(100, 'The deposit amount must be at least $1.00.'),
  method: paymentMethodKeySchema,
  note: z.string().trim().max(500).optional(),
});
export const estimateDepositReportResponseSchema = z.object({
  report: estimateDepositReportSchema,
});

export const estimateDraftSchema = invoiceDraftSchema;
export const estimateCreateRequestSchema = z.object({
  draft: estimateDraftSchema,
  template: invoiceTemplateSchema,
  clientEmail: z.string().trim().email('Enter a valid client email.'),
  savedClientId: z.string().trim().min(1).nullable().optional(),
  language: documentLanguageSchema.optional(),
  depositCents: z.number().int().positive().nullable().optional(),
  /** Pro: an unsaved editor draft whose job photos/attachments move onto this document. */
  attachmentDraftId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{8,64}$/)
    .nullable()
    .optional(),
});
export const estimateUpdateRequestSchema = estimateCreateRequestSchema;

export const estimateListItemSchema = z.object({
  id: z.string().min(1),
  language: documentLanguageSchema,
  estimateNumber: z.string().min(1),
  clientName: z.string().min(1),
  clientEmail: z.string().email(),
  savedClientId: z.string().min(1).nullable(),
  recipientSource: z.enum(['saved_client', 'document_snapshot']),
  createdAt: z.string().datetime(),
  sentAt: z.string().datetime().nullable(),
  firstViewedAt: z.string().datetime().nullable(),
  acceptedAt: z.string().datetime().nullable(),
  rejectedAt: z.string().datetime().nullable(),
  decisionAt: z.string().datetime().nullable(),
  convertedAt: z.string().datetime().nullable(),
  status: estimateStatusSchema,
  totalCents: z.number().int().nonnegative(),
  depositCents: z.number().int().positive().nullable(),
  reviewUrl: z.string().url(),
  convertedHostedInvoiceId: z.string().nullable(),
  convertedHostedInvoiceNumber: z.string().min(1).nullable(),
  convertedHostedInvoiceSentAt: z.string().datetime().nullable(),
  convertedHostedUrl: z.string().url().nullable(),
  depositReport: estimateDepositReportSchema.nullable(),
});
export const estimateListResponseSchema = z.object({ items: z.array(estimateListItemSchema) });

export const estimateDetailSchema = estimateListItemSchema.extend({
  draft: estimateDraftSchema,
  template: invoiceTemplateSchema,
  documentSpec: documentSpecSchema,
});
export const estimateDetailResponseSchema = z.object({ item: estimateDetailSchema });

export const estimateMutationResponseSchema = z.object({ item: estimateDetailSchema });
export const estimateSendResponseSchema = z.object({
  id: z.string().min(1),
  reviewUrl: z.string().url(),
  clientEmail: z.string().email(),
  estimateNumber: z.string().min(1),
  sentAt: z.string().datetime(),
});
export const estimateSendRequestSchema = z.object({
  confirmedRecipient: z.string().trim().email(),
});
export const estimateErrorSchema = z.object({ error: z.string().min(1) });
export const estimateValidationErrorSchema = z.object({ errors: z.record(z.string(), z.string()) });

export const estimatePublicResponseSchema = z.object({
  id: z.string().min(1),
  language: documentLanguageSchema,
  reviewUrl: z.string().url(),
  senderName: z.string().min(1),
  clientName: z.string().min(1),
  estimateNumber: z.string().min(1),
  issueDate: z.string().min(1),
  dueDate: z.string().min(1),
  totalCents: z.number().int().nonnegative(),
  depositCents: z.number().int().positive().nullable(),
  status: estimateStatusSchema,
  sentAt: z.string().datetime(),
  firstViewedAt: z.string().datetime().nullable(),
  acceptedAt: z.string().datetime().nullable(),
  rejectedAt: z.string().datetime().nullable(),
  decisionAt: z.string().datetime().nullable(),
  convertedAt: z.string().datetime().nullable(),
  convertedHostedInvoiceId: z.string().nullable(),
  convertedHostedUrl: z.string().url().nullable(),
  depositPayment: estimateDepositPaymentSchema,
  documentSpec: documentSpecSchema,
  trialAttribution: z.boolean().default(false),
  /** Pro job photos and attached files (permits, receipts), in display order. */
  attachments: z.array(jobAttachmentSchema).optional(),
});

export const estimateDecisionResponseSchema = z.object({
  status: z.enum(['accepted', 'rejected']),
  estimateId: z.string().min(1),
  decisionAt: z.string().datetime(),
});
export const estimateAcceptResponseSchema = estimateDecisionResponseSchema;
export const estimateVerifyRequestSchema = z.object({ sessionId: z.string().min(1) });
export const estimateVerifyResponseSchema = z.object({
  status: z.enum(['pending', 'accepted', 'failed']),
  estimateId: z.string().min(1),
  paymentId: z.string().min(1),
  checkoutUrl: z.string().url().nullable(),
});

export const estimateConvertResponseSchema = z.object({
  estimateId: z.string().min(1),
  invoiceId: z.string().min(1),
  invoiceNumber: z.string().min(1),
  hostedUrl: z.string().url(),
});

export type EstimateCreateRequest = z.infer<typeof estimateCreateRequestSchema>;
export type EstimateDetail = z.infer<typeof estimateDetailSchema>;
export type EstimateListItem = z.infer<typeof estimateListItemSchema>;
export type EstimatePublicResponse = z.infer<typeof estimatePublicResponseSchema>;
export type EstimateAcceptResponse = z.infer<typeof estimateAcceptResponseSchema>;
export type EstimateDepositPayment = z.infer<typeof estimateDepositPaymentSchema>;
export type EstimateDepositReport = z.infer<typeof estimateDepositReportSchema>;
