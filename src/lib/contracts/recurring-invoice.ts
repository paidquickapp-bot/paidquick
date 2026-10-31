// @polsia:user-owned — recurring retainer invoice REST contract.
import { z } from 'zod';
import { documentLanguageSchema } from '@/lib/contracts/document-language';
import { invoiceDraftSchema, invoiceTemplateSchema } from '@/lib/contracts/hosted-invoice';

export const recurringIntervalSchema = z
  .object({
    kind: z.enum(['weekly', 'monthly', 'custom']),
    value: z.number().int().positive(),
    unit: z.enum(['days', 'weeks', 'months']),
  })
  .superRefine((value, context) => {
    if (value.kind === 'weekly' && (value.value !== 1 || value.unit !== 'weeks')) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['interval'],
        message: 'Weekly schedules use one week.',
      });
    }
    if (value.kind === 'monthly' && (value.value !== 1 || value.unit !== 'months')) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['interval'],
        message: 'Monthly schedules use one month.',
      });
    }
    if (value.kind === 'custom' && value.value > 365) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['interval'],
        message: 'Custom intervals cannot exceed 365 units.',
      });
    }
  });

export const recurringInvoiceCreateRequestSchema = z.object({
  draft: invoiceDraftSchema,
  template: invoiceTemplateSchema,
  clientEmail: z.string().trim().email('Enter a valid client email.'),
  firstIssueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a first issue date.'),
  interval: recurringIntervalSchema,
  /** Customer document language for every generated invoice; stored in the draft snapshot. */
  language: documentLanguageSchema.optional(),
});

export const recurringInvoiceActionSchema = z.object({
  action: z.enum(['pause', 'resume', 'stop']),
});

export const recurringInvoiceDeliverySchema = z.object({
  id: z.string().min(1),
  scheduledIssueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  invoiceNumber: z.string().nullable(),
  hostedUrl: z.string().url().nullable(),
  sentAt: z.string().datetime().nullable(),
  lastError: z.string().nullable(),
});

export const recurringInvoiceItemSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['active', 'paused', 'stopped']),
  clientName: z.string().min(1),
  clientEmail: z.string().email(),
  amountCents: z.number().int().positive(),
  interval: z.string().min(1),
  firstIssueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nextIssueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  lastSentAt: z.string().datetime().nullable(),
  lastError: z.string().nullable(),
  deliveries: z.array(recurringInvoiceDeliverySchema),
});

export const recurringInvoiceListResponseSchema = z.object({
  items: z.array(recurringInvoiceItemSchema),
});
export const recurringInvoiceMutationResponseSchema = z.object({
  item: recurringInvoiceItemSchema,
});
export const recurringInvoiceErrorSchema = z.object({ error: z.string().min(1) });
export const recurringInvoiceValidationErrorSchema = z.object({
  errors: z.record(z.string(), z.string()),
});

export type RecurringInvoiceCreateRequest = z.infer<typeof recurringInvoiceCreateRequestSchema>;
export type RecurringIntervalInput = z.infer<typeof recurringIntervalSchema>;
export type RecurringInvoiceItem = z.infer<typeof recurringInvoiceItemSchema>;
