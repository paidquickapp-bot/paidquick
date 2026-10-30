// @polsia:user-owned — manual invoice reminder preview, send and history contract.
import { z } from 'zod';

export const invoiceManualReminderHistoryItemSchema = z.object({
  id: z.string().min(1),
  recipient: z.string().email(),
  balanceCents: z.number().int().nonnegative(),
  attemptedAt: z.string().datetime(),
  sentAt: z.string().datetime().nullable(),
  lastError: z.string().nullable(),
});

export const invoiceManualReminderPreviewSchema = z.object({
  invoiceId: z.string().min(1),
  invoiceNumber: z.string().min(1),
  recipient: z.string().email(),
  recipientSource: z.enum(['saved_client', 'document_snapshot']),
  snapshotEmail: z.string().email(),
  snapshotDiffers: z.boolean(),
  remainingCents: z.number().int().nonnegative(),
  currency: z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD']),
  hostedUrl: z.string().url(),
  cooldownUntil: z.string().datetime().nullable(),
  history: z.array(invoiceManualReminderHistoryItemSchema),
});

export const invoiceManualReminderRequestSchema = z.object({
  confirmedRecipient: z.string().trim().email(),
});

export const invoiceManualReminderResponseSchema = z.object({
  invoiceId: z.string().min(1),
  invoiceNumber: z.string().min(1),
  recipient: z.string().email(),
  remainingCents: z.number().int().nonnegative(),
  hostedUrl: z.string().url(),
  sentAt: z.string().datetime(),
  cooldownUntil: z.string().datetime(),
});

export type InvoiceManualReminderPreview = z.infer<typeof invoiceManualReminderPreviewSchema>;
export type InvoiceManualReminderHistoryItem = z.infer<
  typeof invoiceManualReminderHistoryItemSchema
>;
