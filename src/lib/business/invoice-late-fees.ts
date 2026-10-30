// @polsia:user-owned — pure hosted-invoice late-fee projection.

import { overdueDaysForDate } from '@/lib/business/money-owed';
import type { DocumentSpec } from '@/lib/pdf/schema';

export const LATE_FEE_PERCENT = 5;
export const DEFAULT_LATE_FEE_DAYS = 7;

export type LateFeePolicy = {
  lateFeeEnabled?: boolean | null;
  lateFeeDays?: number | null;
};

export type LateFeeProjection = {
  document: DocumentSpec;
  lateFeeCents: number;
  overdueDays: number;
  applied: boolean;
};

export function normalizeLateFeePolicy(policy: LateFeePolicy | null | undefined) {
  return {
    lateFeeEnabled: policy?.lateFeeEnabled === true,
    lateFeeDays:
      Number.isInteger(policy?.lateFeeDays) && (policy?.lateFeeDays ?? 0) >= 1
        ? Math.min(policy?.lateFeeDays ?? DEFAULT_LATE_FEE_DAYS, 365)
        : DEFAULT_LATE_FEE_DAYS,
  };
}

function dateValue(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function existingLateFee(document: DocumentSpec): number | null {
  const line = document.lineItems?.find((item) => item.description.startsWith('Late fee ('));
  if (!line || line.quantity !== 1 || line.unitAmountCents < 0) return null;
  return line.unitAmountCents;
}

export function projectLateFee(input: {
  document: DocumentSpec;
  sentAt: Date | string | null | undefined;
  paidCents: number;
  policy?: LateFeePolicy | null;
  now?: Date;
}): LateFeeProjection {
  const priorFee = existingLateFee(input.document);
  if (priorFee !== null) {
    return { document: input.document, lateFeeCents: priorFee, overdueDays: 0, applied: true };
  }

  const policy = normalizeLateFeePolicy(input.policy);
  const dueDate = input.document.meta?.find((row) => row.label === 'Due date')?.value ?? '';
  const overdueDays = overdueDaysForDate(dueDate, input.now);
  const baseTotalCents = input.document.totalCents ?? 0;
  const eligible =
    policy.lateFeeEnabled &&
    dateValue(input.sentAt) !== null &&
    baseTotalCents > 0 &&
    input.paidCents < baseTotalCents &&
    overdueDays >= policy.lateFeeDays;

  if (!eligible) return { document: input.document, lateFeeCents: 0, overdueDays, applied: false };

  const lateFeeCents = Math.round((baseTotalCents * LATE_FEE_PERCENT) / 100);
  return {
    document: {
      ...input.document,
      lineItems: [
        ...(input.document.lineItems ?? []),
        {
          description: `Late fee (${LATE_FEE_PERCENT}%, ${overdueDays} days overdue)`,
          quantity: 1,
          unitAmountCents: lateFeeCents,
        },
      ],
      totalCents: baseTotalCents + lateFeeCents,
    },
    lateFeeCents,
    overdueDays,
    applied: true,
  };
}
