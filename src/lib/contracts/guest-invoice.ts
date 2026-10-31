// @polsia:user-owned — anonymous invoice PDF verification REST contract.
import { z } from 'zod';
import { invoiceDocumentSpecSchema } from '@/lib/pdf/invoice-layout';

export const guestInvoiceEmailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email address.')
  .max(254, 'Enter a valid email address.')
  .email('Enter a valid email address.')
  .transform((email) => email.toLowerCase());

export const guestInvoiceFileNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[A-Za-z0-9._-]+\.pdf$/i, 'The invoice filename must be a PDF.');

export const guestInvoiceVisitorIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{8,128}$/)
  .optional();

export const guestInvoiceChallengeRequestSchema = z.object({
  email: guestInvoiceEmailSchema,
  documentSpec: invoiceDocumentSpecSchema,
  fileName: guestInvoiceFileNameSchema.optional(),
  requestToken: z.string().trim().min(20).max(160).optional(),
  token: z.string().trim().min(20).max(160).optional(),
  visitorId: guestInvoiceVisitorIdSchema,
  marketingOptIn: z.boolean(),
});

export const guestInvoiceChallengeResponseSchema = z.object({
  status: z.literal('awaiting_verification'),
  token: z.string().min(20),
  emailMasked: z.string().min(3),
  expiresAt: z.string().datetime(),
});

export const guestInvoiceDeliveryRequestSchema = z.object({
  token: z.string().trim().min(20).max(160),
});

export const guestInvoiceDeliveryResponseSchema = z.object({
  status: z.literal('sent'),
  email: z.string().email(),
});

export type GuestInvoiceChallengeRequest = z.infer<typeof guestInvoiceChallengeRequestSchema>;
