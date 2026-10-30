// @polsia:user-owned — shared invoice reminder settings and delivery contract.
import { z } from 'zod';

export const invoiceReminderKindSchema = z.enum([
  'before_due_3',
  'due',
  'overdue_3',
  'overdue_7',
  'overdue_14',
]);

export const INVOICE_REMINDER_PLACEHOLDERS = [
  '{{clientName}}',
  '{{senderName}}',
  '{{invoiceNumber}}',
  '{{amount}}',
  '{{dueDate}}',
  '{{hostedUrl}}',
] as const;

const placeholderPattern = /{{[^{}]+}}/g;

function withSupportedPlaceholders(value: string, label: string) {
  const placeholders = value.match(placeholderPattern) ?? [];
  const supported = new Set<string>(INVOICE_REMINDER_PLACEHOLDERS);
  return placeholders.every((placeholder) => supported.has(placeholder))
    ? true
    : `${label} contains an unsupported placeholder. Use the listed placeholders only.`;
}

export const invoiceReminderSettingsPayloadSchema = z.object({
  paused: z.boolean(),
  threeDaysBeforeEnabled: z.boolean(),
  dueDateEnabled: z.boolean(),
  overdueThreeDaysEnabled: z.boolean(),
  overdueSevenDaysEnabled: z.boolean(),
  overdueFourteenDaysEnabled: z.boolean(),
  subjectTemplate: z
    .string()
    .trim()
    .min(1, 'Enter a reminder subject.')
    .max(200, 'Keep the subject under 200 characters.')
    .superRefine((value, context) => {
      const result = withSupportedPlaceholders(value, 'The subject');
      if (typeof result === 'string') context.addIssue({ code: 'custom', message: result });
    }),
  bodyTemplate: z
    .string()
    .trim()
    .min(1, 'Enter reminder wording.')
    .max(4000, 'Keep the reminder wording under 4,000 characters.')
    .superRefine((value, context) => {
      const result = withSupportedPlaceholders(value, 'The body');
      if (typeof result === 'string') context.addIssue({ code: 'custom', message: result });
    }),
});

export const invoiceReminderDeliverySchema = z.object({
  kind: invoiceReminderKindSchema,
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sentAt: z.string().datetime().nullable(),
  attemptedAt: z.string().datetime().nullable(),
  attemptCount: z.number().int().nonnegative(),
  lastError: z.string().nullable(),
});

export const invoiceReminderSettingsResponseSchema = invoiceReminderSettingsPayloadSchema.extend({
  invoiceId: z.string().min(1),
  unsubscribedAt: z.string().datetime().nullable(),
  deliveries: z.array(invoiceReminderDeliverySchema),
  lastSentAt: z.string().datetime().nullable(),
});

export const invoiceReminderErrorSchema = z.object({
  error: z.string().min(1),
});

export type InvoiceReminderKind = z.infer<typeof invoiceReminderKindSchema>;
export type InvoiceReminderSettingsPayload = z.infer<typeof invoiceReminderSettingsPayloadSchema>;
export type InvoiceReminderDelivery = z.infer<typeof invoiceReminderDeliverySchema>;
export type InvoiceReminderSettingsResponse = z.infer<typeof invoiceReminderSettingsResponseSchema>;
