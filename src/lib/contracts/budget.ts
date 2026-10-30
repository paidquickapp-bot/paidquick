// @polsia:user-owned — shared contract for the anonymous monthly budget planner.
import { z } from 'zod';

export const MAX_BUDGET_ENTRIES = 50;
export const MAX_BUDGET_LABEL_LENGTH = 80;
export const MAX_BUDGET_AMOUNT_CENTS = 100_000_000;

export const BudgetEntry = z.object({
  id: z.string().min(1).max(100),
  label: z.string().trim().min(1).max(MAX_BUDGET_LABEL_LENGTH),
  amountCents: z.number().int().nonnegative().max(MAX_BUDGET_AMOUNT_CENTS),
  source: z.enum(['manual', 'paid-invoice']).optional(),
  sourceInvoiceId: z.string().min(1).max(100).optional(),
});

export const BudgetPlan = z.object({
  income: z.array(BudgetEntry).max(MAX_BUDGET_ENTRIES),
  bills: z.array(BudgetEntry).max(MAX_BUDGET_ENTRIES),
});

export type BudgetEntry = z.infer<typeof BudgetEntry>;
export type BudgetPlan = z.infer<typeof BudgetPlan>;
