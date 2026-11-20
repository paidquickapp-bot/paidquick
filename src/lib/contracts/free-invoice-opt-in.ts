// @polsia:user-owned — contract for the optional email opt-in at the free invoice download.
import { z } from 'zod';
import {
  guestInvoiceEmailSchema,
  guestInvoiceFileNameSchema,
  guestInvoiceVisitorIdSchema,
} from '@/lib/contracts/guest-invoice';
import { invoiceDocumentSpecSchema } from '@/lib/pdf/invoice-layout';

/** Exact checkbox text William approved (Nov 20, 2026). Stored with each consent. */
export const FREE_INVOICE_OPT_IN_TEXT = {
  en: 'Email me a copy of this invoice and a few short tips on getting paid (optional).',
  es: 'Envíame una copia de esta factura y unos consejos cortos para cobrar (opcional).',
} as const;

export const freeInvoiceOptInRequestSchema = z.object({
  email: guestInvoiceEmailSchema,
  /** The box must be ticked; an unticked box never reaches the server. */
  consent: z.literal(true),
  language: z.enum(['en', 'es']),
  sourcePage: z
    .string()
    .trim()
    .regex(/^\/[A-Za-z0-9/_-]{0,199}$/, 'Invalid page.'),
  visitorId: guestInvoiceVisitorIdSchema,
  documentSpec: invoiceDocumentSpecSchema.optional(),
  fileName: guestInvoiceFileNameSchema.optional(),
});

export const freeInvoiceOptInResponseSchema = z.object({ status: z.literal('saved') });

export type FreeInvoiceOptInRequest = z.infer<typeof freeInvoiceOptInRequestSchema>;
