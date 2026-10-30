// @polsia:user-owned — monthly free invoice PDF usage contract.

import { z } from 'zod';

export const FREE_INVOICE_LIMIT_MESSAGE =
  "You've used your 3 free invoice PDFs this month. Start your 7-day Pro trial for unlimited invoices.";

export const invoiceUsageResponseSchema = z.object({
  activePro: z.boolean(),
  limit: z.number().int().nullable(),
  used: z.number().int().nonnegative(),
  remaining: z.number().int().nonnegative().nullable(),
  periodKey: z.string().nullable(),
});

export const invoiceUsageLookupSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1)
    .max(254)
    .email()
    .transform((email) => email.toLowerCase()),
});

export const INVOICE_USAGE_EMAIL_STORAGE_KEY = 'paidquick.invoice-usage-email';

export type InvoiceUsageResponse = z.infer<typeof invoiceUsageResponseSchema>;
