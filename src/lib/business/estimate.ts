// @polsia:user-owned — pure estimate rules and document mapping.
import {
  buildInvoiceDocument,
  calculateInvoiceTotals,
  effectiveInvoiceBusinessName,
  type InvoiceDraft,
  type InvoiceTemplate,
  validateInvoice,
} from '@/lib/business/invoice';
import { readInvoiceLayout } from '@/lib/pdf/invoice-layout';
import type { DocumentSpec } from '@/lib/pdf/schema';

export const ESTIMATE_STATUSES = [
  'draft',
  'sent',
  'accepted',
  'rejected',
  'cancelled',
  'converted',
] as const;
export type EstimateStatus = (typeof ESTIMATE_STATUSES)[number];
export const ESTIMATE_DECISIONS = ['accepted', 'rejected'] as const;
export type EstimateDecision = (typeof ESTIMATE_DECISIONS)[number];

export const ESTIMATE_PAYMENT_STATUSES = ['pending', 'succeeded', 'failed'] as const;
export type EstimatePaymentStatus = (typeof ESTIMATE_PAYMENT_STATUSES)[number];

export const MIN_DEPOSIT_CENTS = 100;

export function resolveEstimateSenderName(
  businessName: string | null | undefined,
  accountProfileName: string | null | undefined,
): string {
  return effectiveInvoiceBusinessName(businessName, accountProfileName);
}

export function withEstimateSenderName(
  documentSpec: DocumentSpec,
  senderName: string,
): DocumentSpec {
  if (!documentSpec.meta) return documentSpec;
  const layout = readInvoiceLayout(documentSpec);
  return {
    ...documentSpec,
    ...(layout
      ? { layout: { ...layout, business: { ...layout.business, name: senderName } } }
      : {}),
    meta: documentSpec.meta.map((row) => {
      if (row.label !== 'From') return row;
      const [, ...details] = row.value.split(' | ');
      return { ...row, value: [senderName, ...details].join(' | ') };
    }),
  };
}

function replaceInvoiceWording(value: string): string {
  return value
    .replace(/\bINVOICE\b/g, 'ESTIMATE')
    .replace(/\bInvoice\b/g, 'Estimate')
    .replace(/\binvoice\b/g, 'estimate');
}

/** Keep estimate document presentation distinct from the invoice document builder. */
export function normalizeEstimateDocument(
  documentSpec: DocumentSpec,
  estimateNumber = 'Draft',
): DocumentSpec {
  const meta = (documentSpec.meta ?? []).map((row) => ({
    ...row,
    label: row.label === 'Invoice number' ? 'Estimate number' : row.label,
  }));

  if (!meta.some((row) => row.label === 'Estimate number')) {
    meta.unshift({ label: 'Estimate number', value: estimateNumber.trim() || 'Draft' });
  }

  return {
    ...documentSpec,
    title: replaceInvoiceWording(documentSpec.title),
    ...(documentSpec.subtitle ? { subtitle: replaceInvoiceWording(documentSpec.subtitle) } : {}),
    meta,
  };
}

export function validateEstimateDraft(draft: InvoiceDraft): Record<string, string> {
  return validateInvoice(draft);
}

export function validateDeposit(depositCents: number | null | undefined, totalCents: number) {
  if (depositCents === null || depositCents === undefined) return null;
  if (!Number.isInteger(depositCents) || depositCents < MIN_DEPOSIT_CENTS) {
    return 'Deposit must be at least $1.00.';
  }
  if (depositCents > totalCents) return 'Deposit cannot be greater than the estimate total.';
  return null;
}

export function matchesDepositAmount(
  expectedCents: number,
  grossAmountUsd: number | null | undefined,
): boolean {
  return (
    grossAmountUsd !== null &&
    grossAmountUsd !== undefined &&
    Math.round(grossAmountUsd * 100) === expectedCents
  );
}

export function buildEstimateDocument(
  draft: InvoiceDraft,
  template: InvoiceTemplate,
  extras: { depositCents?: number | null } = {},
): { documentSpec: DocumentSpec; fileName: string; totalCents: number } {
  const invoice = buildInvoiceDocument(draft, template);
  const layout = invoice.documentSpec.layout
    ? {
        ...invoice.documentSpec.layout,
        kind: 'estimate' as const,
        ...(extras.depositCents && extras.depositCents > 0
          ? { depositCents: extras.depositCents }
          : {}),
      }
    : undefined;
  const documentSpec = normalizeEstimateDocument(
    {
      ...invoice.documentSpec,
      ...(layout ? { layout } : {}),
      title: 'ESTIMATE',
      subtitle: `${draft.businessName.trim() || 'Your business'} | ${draft.clientName.trim() || 'Your client'}`,
      footer: 'Thank you for considering this estimate. Prepared with PaidQuick.',
    },
    draft.invoiceNumber,
  );
  return {
    documentSpec,
    fileName: `paidquick-estimate-${draft.invoiceNumber.trim() || 'draft'}.pdf`,
    totalCents: calculateInvoiceTotals(draft).totalCents,
  };
}

export function withEstimateReference(
  documentSpec: DocumentSpec,
  estimateNumber: string,
): DocumentSpec {
  return {
    ...documentSpec,
    meta: [
      ...(documentSpec.meta ?? []).filter((row) => row.label !== 'Estimate reference'),
      { label: 'Estimate reference', value: estimateNumber },
    ],
  };
}

export function canAcceptEstimate(status: EstimateStatus): boolean {
  return status === 'sent';
}

export function canRejectEstimate(status: EstimateStatus): boolean {
  return status === 'sent';
}

/** Return the terminal decision only for a currently published estimate. */
export function resolveEstimateDecision(
  status: EstimateStatus,
  decision: EstimateDecision,
): EstimateDecision | null {
  if (decision === 'accepted' && !canAcceptEstimate(status)) return null;
  if (decision === 'rejected' && !canRejectEstimate(status)) return null;
  return decision;
}

export function canConvertEstimate(status: EstimateStatus): boolean {
  return status === 'accepted' || status === 'converted';
}

export function isEstimateStatus(value: string): value is EstimateStatus {
  return (ESTIMATE_STATUSES as readonly string[]).includes(value);
}

export function isEstimatePaymentStatus(value: string): value is EstimatePaymentStatus {
  return (ESTIMATE_PAYMENT_STATUSES as readonly string[]).includes(value);
}
