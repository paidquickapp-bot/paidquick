// @polsia:user-owned — client-safe REST contract for bearer-token invoice portals.
import { z } from 'zod';
import { hostedInvoiceQrSchema } from '@/lib/business/hosted-invoice-qr';
import { invoiceLifecycleStatusSchema } from '@/lib/business/invoice-status';
import { documentLanguageSchema } from '@/lib/contracts/document-language';
import { paymentRequestSchema } from '@/lib/contracts/hosted-invoice';
import { paymentMethodOptionSchema, paymentSummarySchema } from '@/lib/contracts/invoice-payments';
import { documentSpecSchema } from '@/lib/pdf/schema';

export const clientPortalCurrencySchema = z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD']);

export const clientPortalReceiptSchema = z.object({
  id: z.string().min(1),
  paidAt: z.string().datetime(),
  amountCents: z.number().int().positive(),
  method: z.string().min(1),
  fileName: z.string().min(1),
  documentSpec: documentSpecSchema,
});

export const clientPortalInvoiceSchema = z.object({
  id: z.string().min(1),
  token: z.string().min(1),
  hostedUrl: z.string().url(),
  qr: hostedInvoiceQrSchema,
  fileName: z.string().min(1),
  invoiceNumber: z.string().min(1),
  issueDate: z.string().min(1),
  dueDate: z.string().min(1),
  totalCents: z.number().int().nonnegative(),
  lateFeeCents: z.number().int().nonnegative(),
  paymentRequest: paymentRequestSchema.nullable().optional(),
  currency: clientPortalCurrencySchema,
  status: invoiceLifecycleStatusSchema,
  documentSpec: documentSpecSchema,
  payments: z.object({
    summary: paymentSummarySchema,
    methods: z.array(paymentMethodOptionSchema),
  }),
  receipts: z.array(clientPortalReceiptSchema),
  language: documentLanguageSchema.optional(),
});

export const clientPortalResponseSchema = z.object({
  clientName: z.string().min(1),
  portalUrl: z.string().url(),
  /** Customer language for the portal chrome: the language of the client's latest invoice. */
  language: documentLanguageSchema.optional(),
  invoices: z.array(clientPortalInvoiceSchema),
});

export const clientPortalErrorSchema = z.object({ error: z.string().min(1) });

export type ClientPortalResponse = z.infer<typeof clientPortalResponseSchema>;
export type ClientPortalInvoice = z.infer<typeof clientPortalInvoiceSchema>;
