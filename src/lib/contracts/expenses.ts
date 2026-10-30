// @polsia:user-owned — shared Pro expense ledger REST contracts.
import { z } from 'zod';

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date in YYYY-MM-DD format.')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'Use a valid calendar date.');

const positiveCents = z.number().int().safe().positive('Amount must be greater than zero.');

export const expenseReceiptPayloadSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/gif', 'image/webp']),
  data: z
    .string()
    .regex(/^[A-Za-z0-9+/]*={0,2}$/, 'Receipt data is invalid.')
    .max(12_000_000),
});

export const expenseItemSchema = z.object({
  id: z.string().min(1),
  expenseDate: dateOnly,
  amountCents: positiveCents,
  category: z.string().trim().min(1).max(80),
  note: z.string().max(1000).nullable(),
  receiptUrl: z.string().url().nullable(),
  receiptFileName: z.string().min(1).nullable(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export const expenseListSchema = z.object({
  items: z.array(expenseItemSchema),
});

const expenseFields = {
  expenseDate: dateOnly,
  amountCents: positiveCents,
  category: z.string().trim().min(1).max(80),
  note: z.string().trim().max(1000).nullable().optional(),
  receipt: expenseReceiptPayloadSchema.nullable().optional(),
  removeReceipt: z.boolean().optional(),
};

export const expenseCreateSchema = z.object(expenseFields).strict();

export const expenseUpdateSchema = z
  .object({
    id: z.string().min(1),
    ...expenseFields,
  })
  .strict()
  .refine(
    (value) =>
      value.expenseDate !== undefined ||
      value.amountCents !== undefined ||
      value.category !== undefined ||
      value.note !== undefined ||
      value.receipt !== undefined ||
      value.removeReceipt !== undefined,
    'Include at least one field to update.',
  );

export const expenseDeleteSchema = z.object({ id: z.string().min(1) }).strict();

export type ExpenseItem = z.infer<typeof expenseItemSchema>;
export type ExpenseList = z.infer<typeof expenseListSchema>;
export type ExpenseCreate = z.infer<typeof expenseCreateSchema>;
export type ExpenseUpdate = z.infer<typeof expenseUpdateSchema>;
export type ExpenseReceiptPayload = z.infer<typeof expenseReceiptPayloadSchema>;
