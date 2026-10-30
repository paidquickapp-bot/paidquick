// @polsia:user-owned — private monthly invoice PDF usage report contract.

import { z } from 'zod';

export const invoiceUsageIdentityTypeSchema = z.enum(['signed_in_user', 'guest_email']);

export const invoiceUsageReportRowSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  identityType: invoiceUsageIdentityTypeSchema,
  used: z.number().int().nonnegative(),
  reserved: z.number().int().nonnegative(),
  limit: z.literal(3),
  lastSuccessfulDownloadAt: z.string().datetime().nullable(),
  reachedLimit: z.boolean(),
});

export const invoiceUsageReportSchema = z.object({
  generatedAt: z.string().datetime(),
  period: z.object({
    start: z.string(),
    end: z.string(),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
  }),
  totals: z.object({
    used: z.number().int().nonnegative(),
    reserved: z.number().int().nonnegative(),
  }),
  rows: z.array(invoiceUsageReportRowSchema),
});

export type InvoiceUsageReport = z.infer<typeof invoiceUsageReportSchema>;
