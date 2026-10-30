// @polsia:user-owned — pure invoice payment calculations and state projection.

import { type LateFeePolicy, projectLateFee } from '@/lib/business/invoice-late-fees';
import type { PaymentMode, PaymentStatus, PaymentSummary } from '@/lib/contracts/invoice-payments';
import type { DocumentSpec } from '@/lib/pdf/schema';

export type InvoiceSettlementPayment = { amountCents: number; status: PaymentStatus };
export type InvoiceSettlementReport = {
  reportedAmountCents: number;
  status: 'reported' | 'confirmed' | 'rejected';
};

export function centsToUsd(cents: number): number {
  return cents / 100;
}

export function isValidPaymentCents(value: number, minimumCents = 100): boolean {
  return Number.isInteger(value) && value >= minimumCents;
}

export function calculateRemainingBalance(totalCents: number, paidCents: number): number {
  return Math.max(totalCents - paidCents, 0);
}

export function calculateAvailableBalance(
  totalCents: number,
  paidCents: number,
  pendingCents: number,
): number {
  return Math.max(totalCents - paidCents - pendingCents, 0);
}

export function validatePaymentAmount(
  amountCents: number,
  totalCents: number,
  paidCents: number,
  pendingCents: number,
  minimumCents = 100,
): string | null {
  if (!isValidPaymentCents(amountCents, minimumCents)) {
    return minimumCents === 1
      ? 'Payment must be at least $0.01.'
      : 'Payment must be at least $1.00.';
  }
  const available = calculateAvailableBalance(totalCents, paidCents, pendingCents);
  if (available < minimumCents) return 'There is no balance available for another payment.';
  if (amountCents > available) return 'Payment cannot be greater than the available balance.';
  return null;
}

export function projectPaymentStatus(
  totalCents: number,
  paidCents: number,
  pendingCents: number,
  reportedCents = 0,
): PaymentSummary['status'] {
  if (paidCents >= totalCents && totalCents > 0) return 'paid';
  if (reportedCents > 0) return 'reported';
  if (pendingCents > 0) return paidCents > 0 ? 'partial' : 'pending';
  return paidCents > 0 ? 'partial' : 'unpaid';
}

export function calculateSettledPaymentCents(
  payments: Array<{ amountCents: number; status: PaymentStatus }>,
): number {
  return payments
    .filter((payment) => payment.status === 'succeeded')
    .reduce((sum, payment) => sum + payment.amountCents, 0);
}

export function summarizePayments(
  totalCents: number,
  payments: Array<{ amountCents: number; status: PaymentStatus }>,
  reportedCents = 0,
): PaymentSummary {
  const paidCents = calculateSettledPaymentCents(payments);
  const pendingCents = payments
    .filter((payment) => payment.status === 'pending')
    .reduce((sum, payment) => sum + payment.amountCents, 0);
  return {
    totalCents,
    paidCents,
    remainingCents: calculateRemainingBalance(totalCents, paidCents),
    pendingCents,
    reportedCents,
    status: projectPaymentStatus(totalCents, paidCents, pendingCents, reportedCents),
  };
}

export function calculateInvoiceSettlement(input: {
  document: DocumentSpec;
  sentAt: Date | null;
  policy: LateFeePolicy;
  onlinePayments: InvoiceSettlementPayment[];
  offlinePayments: Array<{ amountCents: number }>;
  reports: InvoiceSettlementReport[];
  now?: Date;
}) {
  const ledger: InvoiceSettlementPayment[] = [
    ...input.onlinePayments,
    ...input.offlinePayments.map((payment) => ({
      amountCents: payment.amountCents,
      status: 'succeeded' as const,
    })),
    ...input.reports
      .filter((report) => report.status === 'confirmed')
      .map((report) => ({
        amountCents: report.reportedAmountCents,
        status: 'succeeded' as const,
      })),
  ];
  const settledCents = calculateSettledPaymentCents(ledger);
  const effective = projectLateFee({
    document: input.document,
    sentAt: input.sentAt,
    paidCents: settledCents,
    policy: input.policy,
    now: input.now,
  });
  const activeReport = input.reports.find((report) => report.status === 'reported');
  const summary = summarizePayments(
    effective.document.totalCents ?? 0,
    ledger,
    activeReport?.reportedAmountCents ?? 0,
  );

  return {
    ledger,
    effective,
    summary,
    availableCents: calculateAvailableBalance(
      summary.totalCents,
      summary.paidCents,
      summary.pendingCents,
    ),
  };
}

export function normalizePaymentMode(mode: PaymentMode): PaymentMode {
  return mode;
}
