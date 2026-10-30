// @polsia:user-owned — saved invoice service REST contract.
import { z } from 'zod';

const serviceNameSchema = z.string().trim().min(1, 'Enter a service name.').max(120);
const serviceDescriptionSchema = z
  .string()
  .trim()
  .min(1, 'Enter a line-item description.')
  .max(500);
const rateCentsSchema = z
  .number({ invalid_type_error: 'Enter a valid non-negative rate.' })
  .int('Rate must be a whole number of cents.')
  .min(0, 'Rate cannot be negative.')
  .max(100_000_000, 'Rate is too large.');

export const savedInvoiceServiceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  rateCents: rateCentsSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const invoiceServiceCreateSchema = z.object({
  name: serviceNameSchema,
  description: serviceDescriptionSchema,
  rateCents: rateCentsSchema,
});

export const invoiceServiceUpdateSchema = invoiceServiceCreateSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Add at least one field to update.');

export const invoiceServiceListResponseSchema = z.object({
  items: z.array(savedInvoiceServiceSchema),
});

export const invoiceServiceMutationResponseSchema = z.object({
  item: savedInvoiceServiceSchema,
});

export const invoiceServiceValidationErrorSchema = z.object({
  errors: z.record(z.string(), z.string()),
});

export type SavedInvoiceService = z.infer<typeof savedInvoiceServiceSchema>;
export type InvoiceServiceCreate = z.infer<typeof invoiceServiceCreateSchema>;
export type InvoiceServiceUpdate = z.infer<typeof invoiceServiceUpdateSchema>;
