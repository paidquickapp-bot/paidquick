// @polsia:user-owned — shared Pro income dashboard REST contracts.
import { z } from 'zod';

const cents = z.number().int().nonnegative();

export const incomeMonthSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  label: z.string().min(1),
  issuedCents: cents,
  paidCents: cents,
  outstandingCents: cents,
  expenseCents: cents,
  netCashCents: z.number().int(),
});

export const incomeClientSchema = z.object({
  clientName: z.string().min(1),
  invoiceCount: z.number().int().positive(),
  invoicedCents: cents,
  paidCents: cents,
  outstandingCents: cents,
});

export const incomePaidInvoiceSchema = z.object({
  invoiceId: z.string().min(1),
  invoiceNumber: z.string().min(1),
  clientName: z.string().min(1),
  amountCents: cents,
  paymentMonth: z.string().regex(/^\d{4}-\d{2}$/),
});

export const incomeExpectedInvoiceSchema = z.object({
  invoiceId: z.string().min(1),
  invoiceNumber: z.string().min(1),
  clientName: z.string().min(1),
  amountCents: cents,
  dueMonth: z.string().regex(/^\d{4}-\d{2}$/),
});

export const incomeSettingsUpdateSchema = z.object({
  taxRatePercent: z.number().int().min(0).max(100),
});

export const incomeSettingsResponseSchema = z.object({
  taxRatePercent: z.number().int().min(0).max(100),
});

export const incomeResponseSchema = z.object({
  months: z.array(incomeMonthSchema),
  clients: z.array(incomeClientSchema),
  paidCents: cents,
  outstandingCents: cents,
  currentMonthPaidCents: cents,
  currentMonthExpectedCents: cents,
  totalExpensesCents: cents,
  currentMonthExpensesCents: cents,
  netCashCents: z.number().int(),
  currentMonthNetCashCents: z.number().int(),
  paidInvoices: z.array(incomePaidInvoiceSchema),
  expectedUnpaidInvoices: z.array(incomeExpectedInvoiceSchema),
  taxRatePercent: z.number().int().min(0).max(100),
  estimatedSetAsideCents: cents,
  disclaimer: z.string().min(1),
  currentMonth: z.string().regex(/^\d{4}-\d{2}$/),
});

export type IncomeDashboardResponse = z.infer<typeof incomeResponseSchema>;
export type IncomePaidInvoice = z.infer<typeof incomePaidInvoiceSchema>;
export type IncomeExpectedInvoice = z.infer<typeof incomeExpectedInvoiceSchema>;
