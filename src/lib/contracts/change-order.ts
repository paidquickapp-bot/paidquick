// @polsia:user-owned — typed REST contract for Pro change orders and public approval.
import { z } from 'zod';
import { documentLanguageSchema } from '@/lib/contracts/document-language';
import {
  paymentMethodKeySchema,
  paymentMethodOptionSchema,
} from '@/lib/contracts/invoice-payments';

export const changeOrderStatusSchema = z.enum(['draft', 'sent', 'approved', 'rejected']);

export const changeOrderLineSchema = z.object({
  description: z.string().trim().min(1, 'Add a description.').max(500),
  quantity: z
    .number()
    .positive('Use a quantity above 0.')
    .max(100_000)
    .refine(
      (value) => Math.abs(value * 10_000 - Math.round(value * 10_000)) < 1e-6,
      'Use up to 4 decimals.',
    ),
  /** Cents per unit. Negative for removed work (a credit). */
  rateCents: z
    .number()
    .int()
    .min(-100_000_000, 'Amount is too large.')
    .max(100_000_000, 'Amount is too large.'),
});

export const changeOrderCreateRequestSchema = z.object({
  reason: z.string().trim().min(1, 'Say why the job changed.').max(2000),
  lines: z.array(changeOrderLineSchema).min(1, 'Add at least one line.').max(50),
  language: documentLanguageSchema.optional(),
  /** Optional deposit (cents) the client pays after approving; at most the change amount. */
  depositCents: z
    .number()
    .int()
    .min(100, 'The deposit must be at least $1.00.')
    .max(100_000_000, 'Amount is too large.')
    .nullable()
    .optional(),
});

export const changeOrderDepositReportStatusSchema = z.enum(['reported', 'confirmed', 'rejected']);
export const changeOrderDepositReportSchema = z.object({
  id: z.string().min(1),
  changeOrderId: z.string().min(1),
  reportedAmountCents: z.number().int().positive(),
  method: paymentMethodKeySchema,
  note: z.string().nullable(),
  status: changeOrderDepositReportStatusSchema,
  reportedAt: z.string().datetime(),
  confirmedAt: z.string().datetime().nullable(),
});
export const changeOrderDepositPaymentSchema = z.object({
  methods: z.array(paymentMethodOptionSchema),
  report: changeOrderDepositReportSchema.nullable(),
});
export const changeOrderDepositReportRequestSchema = z.object({
  amountCents: z.number().int().min(100, 'The deposit amount must be at least $1.00.'),
  method: paymentMethodKeySchema,
  note: z.string().trim().max(500).optional(),
});
export const changeOrderDepositReportResponseSchema = z.object({
  report: changeOrderDepositReportSchema,
});

export const changeOrderItemSchema = z.object({
  id: z.string().min(1),
  estimateId: z.string().min(1),
  number: z.string().min(1),
  language: documentLanguageSchema,
  reason: z.string(),
  lines: z.array(changeOrderLineSchema),
  amountCents: z.number().int(),
  /** Change in job total including tax at the estimate's rate. */
  changeTotalCents: z.number().int(),
  depositCents: z.number().int().nullable(),
  depositReport: changeOrderDepositReportSchema.nullable(),
  status: changeOrderStatusSchema,
  reviewUrl: z.string().url(),
  sentAt: z.string().datetime().nullable(),
  firstViewedAt: z.string().datetime().nullable(),
  decisionAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});

export const changeOrderListResponseSchema = z.object({
  estimateId: z.string().min(1),
  estimateNumber: z.string().min(1),
  estimateStatus: z.string().min(1),
  clientName: z.string(),
  clientEmail: z.string(),
  originalTotalCents: z.number().int(),
  /** Original estimate total plus every approved change order. */
  revisedTotalCents: z.number().int(),
  /** Pre-tax version of revisedTotalCents, so the editor can preview a new total exactly. */
  revisedSubtotalCents: z.number().int(),
  taxRatePercent: z.number(),
  items: z.array(changeOrderItemSchema),
});

export const changeOrderMutationResponseSchema = z.object({ item: changeOrderItemSchema });

export const changeOrderSendRequestSchema = z.discriminatedUnion('delivery', [
  z.object({ delivery: z.literal('email'), confirmedRecipient: z.string().trim().email() }),
  /** Mark as sent without email so the owner can share the link by WhatsApp or text. */
  z.object({ delivery: z.literal('link') }),
]);

export const changeOrderSendResponseSchema = z.object({
  item: changeOrderItemSchema,
  emailed: z.boolean(),
});

export const changeOrderPublicLineSchema = changeOrderLineSchema.extend({
  amountCents: z.number().int(),
});

export const changeOrderPublicResponseSchema = z.object({
  id: z.string().min(1),
  language: documentLanguageSchema,
  number: z.string().min(1),
  reason: z.string(),
  lines: z.array(changeOrderPublicLineSchema),
  status: changeOrderStatusSchema,
  /** True when the job was invoiced or closed before the client decided. */
  closed: z.boolean(),
  senderName: z.string().min(1),
  clientName: z.string(),
  estimateNumber: z.string().min(1),
  originalTotalCents: z.number().int(),
  previousTotalCents: z.number().int(),
  changeTotalCents: z.number().int(),
  newTotalCents: z.number().int(),
  taxRatePercent: z.number(),
  sentAt: z.string().datetime(),
  decisionAt: z.string().datetime().nullable(),
  /** Deposit asked for this change; payment options appear once the client approves. */
  depositCents: z.number().int().nullable(),
  depositPayment: changeOrderDepositPaymentSchema,
  /** True once the estimate became an invoice: the deposit is then paid on the invoice. */
  invoiced: z.boolean(),
});

export const changeOrderDecisionResponseSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  changeOrderId: z.string().min(1),
  decisionAt: z.string().datetime(),
});

export type ChangeOrderCreateRequest = z.infer<typeof changeOrderCreateRequestSchema>;
export type ChangeOrderItem = z.infer<typeof changeOrderItemSchema>;
export type ChangeOrderListResponse = z.infer<typeof changeOrderListResponseSchema>;
export type ChangeOrderPublicResponse = z.infer<typeof changeOrderPublicResponseSchema>;
export type ChangeOrderDepositReport = z.infer<typeof changeOrderDepositReportSchema>;
export type ChangeOrderDepositPayment = z.infer<typeof changeOrderDepositPaymentSchema>;
