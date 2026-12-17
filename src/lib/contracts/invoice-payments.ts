// @polsia:user-owned — shared invoice payment REST contracts.
import { z } from 'zod';
import { invoiceLifecycleStatusSchema } from '@/lib/business/invoice-status';

const instructionValue = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .transform((value) => (value === '' ? null : value));

const cashAppDestination = z
  .preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
    instructionValue,
  )
  .refine((value) => {
    if (value === null) return true;
    if (/^\$[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value)) return true;
    try {
      const url = new URL(value);
      return (
        url.protocol === 'https:' &&
        ['cash.app', 'www.cash.app'].includes(url.hostname.toLowerCase())
      );
    } catch {
      return false;
    }
  }, 'Enter a Cash App cashtag (for example, $yourname) or an HTTPS cash.app link.');

export const paymentMethodKeySchema = z.enum([
  'stripePaymentLink',
  'paypal',
  'venmo',
  'cashApp',
  'squarePaymentLink',
  'zelle',
  'bankTransfer',
  'check',
]);

export const paymentMethodOptionSchema = z.object({
  key: paymentMethodKeySchema,
  label: z.string().min(1),
  value: z.string().min(1).max(500),
  actionUrl: z.string().url().nullable(),
  prefillNote: z.string().min(1),
});

export const paymentInstructionsSchema = z.object({
  stripePaymentLink: instructionValue,
  zelle: instructionValue,
  venmo: instructionValue,
  paypal: instructionValue,
  cashApp: instructionValue,
  squarePaymentLink: instructionValue,
  bankTransfer: instructionValue,
  check: instructionValue,
});

export const paymentSettingsResponseSchema = paymentInstructionsSchema;

export const paymentSettingsUpdateSchema = paymentInstructionsSchema.extend({
  cashApp: cashAppDestination,
});

export const paymentModeSchema = z.enum(['full', 'deposit', 'partial']);
export const paymentStatusSchema = z.enum(['pending', 'succeeded', 'failed']);

export const paymentSummarySchema = z.object({
  totalCents: z.number().int().nonnegative(),
  paidCents: z.number().int().nonnegative(),
  remainingCents: z.number().int().nonnegative(),
  pendingCents: z.number().int().nonnegative(),
  reportedCents: z.number().int().nonnegative(),
  status: z.enum(['unpaid', 'pending', 'partial', 'reported', 'paid']),
});

export const paymentReportStatusSchema = z.enum(['reported', 'confirmed', 'rejected']);
export const paymentReportMethodSchema = paymentMethodKeySchema;
export const paymentReportSchema = z.object({
  id: z.string().min(1),
  invoiceId: z.string().min(1),
  reportedAmountCents: z.number().int().positive(),
  method: paymentReportMethodSchema,
  note: z.string().nullable(),
  status: paymentReportStatusSchema,
  reportedAt: z.string().datetime(),
  confirmedAt: z.string().datetime().nullable(),
});

export const paymentReportRequestSchema = z.object({
  amountCents: z.number().int().min(100, 'The payment amount must be at least 1.00.').optional(),
  method: paymentReportMethodSchema,
  note: z.string().trim().max(500).optional(),
});

export const paymentReportResponseSchema = z.object({
  report: paymentReportSchema,
  summary: paymentSummarySchema,
  status: invoiceLifecycleStatusSchema,
});

export const paymentReportConfirmResponseSchema = paymentReportResponseSchema;

export const hostedInvoicePaymentResponseSchema = z.object({
  summary: paymentSummarySchema,
  methods: z.array(paymentMethodOptionSchema),
  report: paymentReportSchema.nullable(),
});

export const offlinePaymentMethodSchema = z.enum([
  'cash',
  'check',
  'zelle',
  'venmo',
  'cashApp',
  'paypal',
  'other',
]);
export const offlinePaymentModeSchema = z.enum(['full', 'partial']);

export const offlinePaymentRequestSchema = z
  .object({
    amountCents: z.number().int().min(1, 'The payment amount must be at least 0.01.').optional(),
    method: offlinePaymentMethodSchema,
    note: z.string().trim().max(500).optional(),
    mode: offlinePaymentModeSchema.optional(),
  })
  .superRefine((value, context) => {
    if (value.mode === 'full' && value.amountCents !== undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['amountCents'],
        message: 'The full settlement amount is calculated from the current invoice balance.',
      });
    }
  });

export const offlinePaymentResponseSchema = z.object({
  id: z.string().min(1),
  amountCents: z.number().int().positive(),
  method: offlinePaymentMethodSchema,
  note: z.string().nullable(),
  paidAt: z.string().datetime(),
  summary: paymentSummarySchema,
  status: invoiceLifecycleStatusSchema,
});

export const fullOfflinePaymentResponseSchema = z.discriminatedUnion('result', [
  offlinePaymentResponseSchema.extend({ result: z.literal('recorded') }),
  z.object({
    result: z.literal('already-paid'),
    id: z.null(),
    amountCents: z.literal(0),
    method: offlinePaymentMethodSchema.nullable(),
    note: z.null(),
    paidAt: z.null(),
    summary: paymentSummarySchema,
    status: z.literal('paid'),
  }),
]);

export const paymentSessionRequestSchema = z.object({
  amountCents: z.number().int().positive().optional(),
  mode: paymentModeSchema,
  portalToken: z.string().min(1).optional(),
});

export const paymentSessionResponseSchema = z.object({
  checkoutUrl: z.string().url(),
  sessionReference: z.string().min(1),
  amountCents: z.number().int().positive(),
  status: z.literal('pending'),
});

export const paymentVerificationResponseSchema = z.object({
  status: z.enum(['pending', 'succeeded', 'failed']),
  paymentId: z.string().min(1),
  summary: paymentSummarySchema,
});

export const paymentVerificationRequestSchema = z.object({
  sessionId: z.string().min(1),
});

export const dashboardPaymentRowSchema = z.object({
  id: z.string().min(1),
  invoiceNumber: z.string().min(1),
  clientName: z.string().min(1),
  amountCents: z.number().int().positive(),
  currency: z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD']),
  status: z.enum(['pending', 'succeeded', 'failed', 'reported', 'confirmed', 'rejected']),
  mode: paymentModeSchema,
  createdAt: z.string().datetime(),
  succeededAt: z.string().datetime().nullable(),
  reportedAt: z.string().datetime().nullable(),
});

export const dashboardPaymentsResponseSchema = z.object({
  items: z.array(dashboardPaymentRowSchema),
});

export const payoutStatusResponseSchema = z.object({
  available: z.boolean(),
  status: z.enum(['unavailable', 'not_connected', 'pending', 'connected']),
  message: z.string().min(1),
  onboardingUrl: z.string().url().nullable(),
});

export const paymentErrorSchema = z.object({ error: z.string().min(1) });

export type PaymentInstructions = z.infer<typeof paymentInstructionsSchema>;
export type PaymentMethodKey = z.infer<typeof paymentMethodKeySchema>;
export type PaymentMethodOption = z.infer<typeof paymentMethodOptionSchema>;
export type PaymentSummary = z.infer<typeof paymentSummarySchema>;
export type PaymentMode = z.infer<typeof paymentModeSchema>;
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;
export type DashboardPaymentRow = z.infer<typeof dashboardPaymentRowSchema>;
export type OfflinePaymentMethod = z.infer<typeof offlinePaymentMethodSchema>;
export type OfflinePaymentResponse = z.infer<typeof offlinePaymentResponseSchema>;
export type FullOfflinePaymentResponse = z.infer<typeof fullOfflinePaymentResponseSchema>;
export type PaymentReport = z.infer<typeof paymentReportSchema>;
