// @polsia:user-owned — invoice defaults REST contract.
import { z } from 'zod';
import { isValidTimeZone } from '@/lib/business/time-zones';

export const invoiceDefaultsSchema = z.object({
  numberPrefix: z
    .string()
    .trim()
    .min(1, 'Enter a number prefix.')
    .max(16, 'Use 16 characters or fewer.')
    .regex(/^[A-Za-z][A-Za-z0-9_-]*$/, 'Use letters, numbers, hyphens, or underscores.'),
  nextSequence: z.number().int().min(1).max(2_000_000_000),
  estimateNumberPrefix: z
    .string()
    .trim()
    .min(1, 'Enter an estimate number prefix.')
    .max(16, 'Use 16 characters or fewer.')
    .regex(/^[A-Za-z][A-Za-z0-9_-]*$/, 'Use letters, numbers, hyphens, or underscores.'),
  estimateNextSequence: z.number().int().min(1).max(2_000_000_000),
  paymentTermsDays: z.number().int().min(0).max(365),
  defaultNotes: z.string().max(2_000, 'Use 2,000 characters or fewer.'),
  timeZone: z
    .string()
    .trim()
    .max(100, 'Use a valid IANA timezone.')
    .nullable()
    .refine((value) => value === null || isValidTimeZone(value), 'Use a valid IANA timezone.'),
  lateFeeEnabled: z.boolean(),
  lateFeeDays: z.number().int().min(1, 'Use at least 1 day.').max(365, 'Use 365 days or fewer.'),
});

export const invoiceDefaultsResponseSchema = z.object({
  defaults: invoiceDefaultsSchema,
  nextNumber: z.string().min(1),
  nextEstimateNumber: z.string().min(1),
});

export const invoiceDefaultsUpdateSchema = invoiceDefaultsSchema;

export const invoiceDefaultsValidationErrorSchema = z.object({
  errors: z.record(z.string(), z.string()),
});

export type InvoiceDefaults = z.infer<typeof invoiceDefaultsSchema>;
export type InvoiceDefaultsResponse = z.infer<typeof invoiceDefaultsResponseSchema>;
