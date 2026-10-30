// @polsia:user-owned — pure calculations and normalization for the budget planner.

import type { z } from 'zod';
import {
  BudgetEntry,
  BudgetPlan,
  MAX_BUDGET_AMOUNT_CENTS,
  MAX_BUDGET_ENTRIES,
  MAX_BUDGET_LABEL_LENGTH,
} from '@/lib/contracts/budget';

export const BUDGET_STORAGE_KEY = 'paidquick:budget:v1';
export const MAX_BUDGET_STORAGE_LENGTH = 25_000;

export type BudgetDraftErrors = {
  label?: string;
  amount?: string;
};

export function createSampleBudgetPlan(): BudgetPlan {
  return BudgetPlan.parse({
    income: [
      { id: 'sample-income-painting-jobs', label: 'Painting jobs', amountCents: 450000 },
      { id: 'sample-income-small-repair-jobs', label: 'Small repair jobs', amountCents: 150000 },
    ],
    bills: [
      { id: 'sample-expense-housing', label: 'Housing', amountCents: 150000 },
      { id: 'sample-expense-utilities-phone', label: 'Utilities and phone', amountCents: 30000 },
      { id: 'sample-expense-groceries', label: 'Groceries', amountCents: 45000 },
      { id: 'sample-expense-vehicle-fuel', label: 'Vehicle and fuel', amountCents: 45000 },
      { id: 'sample-expense-insurance', label: 'Insurance', amountCents: 20000 },
      {
        id: 'sample-expense-paint-job-supplies',
        label: 'Paint and job supplies',
        amountCents: 60000,
      },
      {
        id: 'sample-expense-marketing-software',
        label: 'Marketing and software',
        amountCents: 15000,
      },
      { id: 'sample-expense-other', label: 'Other expenses', amountCents: 25000 },
    ],
  });
}

export function sumBudgetEntries(entries: BudgetEntry[]): number {
  return entries.reduce((total, entry) => total + entry.amountCents, 0);
}

export function calculateRemainingCents(plan: BudgetPlan): number {
  return sumBudgetEntries(plan.income) - sumBudgetEntries(plan.bills);
}

export type ImportedIncomeEntry = {
  invoiceId: string;
  label: string;
  amountCents: number;
};

export function mergeImportedIncomeEntries(
  plan: BudgetPlan,
  importedEntries: readonly ImportedIncomeEntry[],
): BudgetPlan {
  const manualIncome = plan.income.filter((entry) => entry.source !== 'paid-invoice');
  const available = Math.max(MAX_BUDGET_ENTRIES - manualIncome.length, 0);
  const imported = importedEntries.slice(0, available).map((entry) => ({
    id: `paid-invoice:${entry.invoiceId}`,
    label: entry.label,
    amountCents: entry.amountCents,
    source: 'paid-invoice' as const,
    sourceInvoiceId: entry.invoiceId,
  }));
  return { ...plan, income: [...manualIncome, ...imported] };
}

export function formatBudgetCents(amountCents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amountCents / 100);
}

export function parseBudgetAmount(value: string): number | null {
  const normalized = value.trim().replace(/^\$/, '').replaceAll(',', '');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [dollars, cents = ''] = normalized.split('.');
  const amountCents = Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
  return Number.isSafeInteger(amountCents) ? amountCents : null;
}

export function validateBudgetDraft(label: string, amount: string): BudgetDraftErrors {
  const errors: BudgetDraftErrors = {};
  const trimmedLabel = label.trim();
  const trimmedAmount = amount.trim();

  if (!trimmedLabel) {
    errors.label = 'Add a label.';
  } else if (trimmedLabel.length > MAX_BUDGET_LABEL_LENGTH) {
    errors.label = `Keep the label under ${MAX_BUDGET_LABEL_LENGTH} characters.`;
  }

  if (!trimmedAmount) {
    errors.amount = 'Enter an amount.';
  } else if (trimmedAmount.startsWith('-')) {
    errors.amount = 'Amount cannot be negative.';
  } else {
    const amountCents = parseBudgetAmount(trimmedAmount);
    if (amountCents === null) {
      errors.amount = 'Use a USD amount with up to two decimal places.';
    } else if (amountCents > MAX_BUDGET_AMOUNT_CENTS) {
      errors.amount = 'Keep each amount at or below $1,000,000.00.';
    }
  }

  return errors;
}

export function normalizeBudgetPlan(input: unknown): BudgetPlan {
  const parsedPlan = BudgetPlan.safeParse(input);
  if (parsedPlan.success) return parsedPlan.data;

  const candidate = typeof input === 'object' && input !== null ? input : {};
  const record = candidate as Record<string, unknown>;
  const normalizeEntries = (value: unknown): BudgetEntry[] => {
    if (!Array.isArray(value)) return [];
    return value.flatMap((entry) => {
      const parsedEntry = BudgetEntry.safeParse(entry);
      return parsedEntry.success ? [parsedEntry.data] : [];
    });
  };

  return BudgetPlan.parse({
    income: normalizeEntries(record.income),
    bills: normalizeEntries(record.bills),
  });
}

export function parseBudgetStorage(value: string | null): BudgetPlan | null {
  if (!value || value.length > MAX_BUDGET_STORAGE_LENGTH) return null;

  try {
    const parsed = BudgetPlan.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function serializeBudgetPlan(plan: BudgetPlan): string {
  return JSON.stringify(BudgetPlan.parse(plan));
}

export type BudgetPlanInput = z.input<typeof BudgetPlan>;
