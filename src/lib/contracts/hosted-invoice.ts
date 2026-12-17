// @polsia:user-owned — shared Pro hosted-invoice REST contract.
import { z } from 'zod';
import { hostedInvoiceQrSchema } from '@/lib/business/hosted-invoice-qr';
import { invoiceLifecycleStatusSchema } from '@/lib/business/invoice-status';
import { INVOICE_TEMPLATE_IDS } from '@/lib/business/invoice-templates';
import { documentLanguageSchema } from '@/lib/contracts/document-language';
import {
  invoiceAccentColorSchema,
  invoiceLogoDataUrlSchema,
} from '@/lib/contracts/invoice-branding';
import {
  hostedInvoicePaymentResponseSchema,
  paymentReportSchema,
} from '@/lib/contracts/invoice-payments';
import { jobAttachmentSchema } from '@/lib/contracts/job-attachments';
import { invoiceLayoutSchema } from '@/lib/pdf/invoice-layout';
import { documentSpecSchema } from '@/lib/pdf/schema';

export const invoiceTemplateSchema = z.enum(INVOICE_TEMPLATE_IDS);

export const invoiceLineDraftSchema = z.object({
  id: z.string().min(1),
  description: z.string(),
  quantity: z.string(),
  rate: z.string(),
});

export const invoiceDraftSchema = z.object({
  businessName: z.string(),
  businessContact: z.string(),
  businessAddress: z.string(),
  clientName: z.string(),
  clientContact: z.string(),
  clientAddress: z.string(),
  invoiceNumber: z.string(),
  issueDate: z.string(),
  dueDate: z.string(),
  taxRate: z.string(),
  notes: z.string(),
  lineItems: z.array(invoiceLineDraftSchema),
});

export const invoiceEditorOptionsSchema = z.object({
  currency: z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD']),
  discount: z.string(),
  logoDataUrl: invoiceLogoDataUrlSchema.nullable(),
  accentColor: invoiceAccentColorSchema.nullable().optional(),
});

export const paymentRequestKindSchema = z.enum(['deposit', 'partial']);
export const paymentRequestSchema = z.object({
  kind: paymentRequestKindSchema,
  amountCents: z.number().int().min(100, 'The requested amount must be at least 1.00.'),
});

export const brandedDocumentSpecSchema = documentSpecSchema.extend({
  currency: z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD']).optional(),
  logoDataUrl: invoiceLogoDataUrlSchema.optional(),
  invoiceAccentColor: invoiceAccentColorSchema.optional(),
  hidePaidQuickFooter: z.boolean().optional(),
  layout: invoiceLayoutSchema.optional(),
});

export const hostedInvoiceCreateRequestSchema = z.object({
  draft: invoiceDraftSchema,
  template: invoiceTemplateSchema,
  clientEmail: z.string().trim().email('Enter a valid client email.'),
  savedClientId: z.string().trim().min(1).nullable().optional(),
  language: documentLanguageSchema.optional(),
  options: invoiceEditorOptionsSchema.optional(),
  paymentRequest: paymentRequestSchema.nullable().optional(),
  paymentTermsDays: z.number().int().min(0).max(365).optional(),
  useAutomaticNumber: z.boolean().default(true),
  /** Pro: an unsaved editor draft whose job photos/attachments move onto this document. */
  attachmentDraftId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{8,64}$/)
    .nullable()
    .optional(),
});

/** Free account save (option 1): the client email is optional because PaidQuick sends nothing. */
export const freeHostedInvoiceSaveRequestSchema = hostedInvoiceCreateRequestSchema.extend({
  clientEmail: z.string().trim().max(320).optional().default(''),
});

export const hostedInvoiceCreateResponseSchema = z.object({
  id: z.string().min(1),
  hostedUrl: z.string().url(),
  fileName: z.string().min(1),
  invoiceNumber: z.string().min(1),
  clientEmail: z.union([z.string().email(), z.literal('')]),
});

/** Free account: the owner turned on the read-only link to share it from their own phone. */
export const invoiceShareResponseSchema = z.object({
  hostedUrl: z.string().url(),
  pdfUrl: z.string().url(),
  sharedAt: z.string().datetime(),
});

export const hostedInvoiceSendRequestSchema = z.object({
  confirmedRecipient: z.string().trim().email(),
});

export const hostedInvoiceSendPreviewResponseSchema = z.object({
  recipientEmail: z.string().email(),
  recipientSource: z.enum(['saved_client', 'document_snapshot']),
});
export type HostedInvoiceSendPreview = z.infer<typeof hostedInvoiceSendPreviewResponseSchema>;

export const hostedInvoiceSendResponseSchema = z.object({
  id: z.string().min(1),
  hostedUrl: z.string().url(),
  clientEmail: z.string().email(),
  invoiceNumber: z.string().min(1),
  sentAt: z.string().datetime(),
  portalUrl: z.string().url(),
});

export const invoiceCurrencySchema = z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD']).optional();

export const hostedInvoicePublicResponseSchema = z.object({
  id: z.string().min(1),
  language: documentLanguageSchema,
  hostedUrl: z.string().url(),
  qr: hostedInvoiceQrSchema,
  fileName: z.string().min(1),
  senderName: z.string().min(1),
  clientName: z.string().min(1),
  invoiceNumber: z.string().min(1),
  issueDate: z.string().min(1),
  dueDate: z.string().min(1),
  paymentTermsLabel: z.string().min(1).optional(),
  totalCents: z.number().int(),
  lateFeeCents: z.number().int().nonnegative(),
  currency: invoiceCurrencySchema,
  status: z.enum(['sent', 'viewed', 'partial', 'payment-reported', 'paid', 'overdue']),
  estimateDepositPaidCents: z.number().int().positive().nullable(),
  documentSpec: brandedDocumentSpecSchema,
  payments: hostedInvoicePaymentResponseSchema,
  paymentRequest: paymentRequestSchema.nullable().optional(),
  trialAttribution: z.boolean().default(false),
  /** The owner has no Pro: a plain read-only page (no Pay buttons, QR or "I've paid"). */
  plain: z.boolean().default(false),
  /** Pro job photos and attached files (permits, receipts), in display order. */
  attachments: z.array(jobAttachmentSchema).optional(),
});

export const hostedInvoiceListItemSchema = z.object({
  id: z.string().min(1),
  language: documentLanguageSchema,
  hostedUrl: z.string().url(),
  invoiceNumber: z.string().min(1),
  clientName: z.string().min(1),
  /** Business name shown on the invoice; used to sign text-message reminders. */
  senderName: z.string().optional(),
  /** Client phone from the invoice's contact details, when one was entered. */
  clientPhone: z.string().nullable().optional(),
  /** Number of job photos attached (Pro). */
  photoCount: z.number().int().nonnegative().optional(),
  createdAt: z.string().datetime(),
  sentAt: z.string().datetime().nullable(),
  firstViewedAt: z.string().datetime().nullable(),
  dueDate: z.string().min(1),
  totalCents: z.number().int().nonnegative(),
  lateFeeCents: z.number().int().nonnegative(),
  currency: z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD']),
  paymentRequest: paymentRequestSchema.nullable().optional(),
  paidCents: z.number().int().nonnegative(),
  remainingCents: z.number().int().nonnegative(),
  pendingCents: z.number().int().nonnegative(),
  reportedCents: z.number().int().nonnegative(),
  overdueDays: z.number().int().nonnegative(),
  report: paymentReportSchema.nullable(),
  status: invoiceLifecycleStatusSchema,
});

export const moneyOwedSummarySchema = z.object({
  outstandingCents: z.number().int().nonnegative(),
  overdueCents: z.number().int().nonnegative(),
  paidThisMonthCents: z.number().int().nonnegative(),
});

export const hostedInvoiceListResponseSchema = z.object({
  items: z.array(hostedInvoiceListItemSchema),
  summary: moneyOwedSummarySchema,
});

export const hostedInvoiceDuplicateResponseSchema = z.object({
  draft: invoiceDraftSchema,
  template: invoiceTemplateSchema,
  language: documentLanguageSchema,
  savedClientId: z.string().min(1).nullable(),
  options: invoiceEditorOptionsSchema,
  paymentRequest: paymentRequestSchema.nullable().optional(),
  paymentTermsDays: z.number().int().min(0).max(365).optional(),
  source: z.enum(['snapshot', 'reconstructed']),
});

export const hostedInvoiceValidationErrorSchema = z.object({
  errors: z.record(z.string(), z.string()),
});

export const hostedInvoiceErrorSchema = z.object({
  error: z.string().min(1),
});

export type HostedInvoiceCreateRequest = z.infer<typeof hostedInvoiceCreateRequestSchema>;
export type HostedInvoiceCreateResponse = z.infer<typeof hostedInvoiceCreateResponseSchema>;
export type HostedInvoiceSendResponse = z.infer<typeof hostedInvoiceSendResponseSchema>;
export type HostedInvoicePublicResponse = z.infer<typeof hostedInvoicePublicResponseSchema>;
export type HostedInvoicePaymentResponse = z.infer<typeof hostedInvoicePaymentResponseSchema>;
export type HostedInvoiceListItem = z.infer<typeof hostedInvoiceListItemSchema>;
export type HostedInvoiceDuplicateResponse = z.infer<typeof hostedInvoiceDuplicateResponseSchema>;
export type MoneyOwedSummary = z.infer<typeof moneyOwedSummarySchema>;
export type PaymentRequest = z.infer<typeof paymentRequestSchema>;
export type PaymentRequestKind = z.infer<typeof paymentRequestKindSchema>;
