// @polsia:user-owned — pure change-order rules: totals, numbering, decisions, invoice merge.
import {
  calculateInvoiceTotals,
  type InvoiceDraft,
  type InvoiceLineDraft,
  parsePercent,
} from '@/lib/business/invoice';
import { changeOrderLineSchema } from '@/lib/contracts/change-order';

export const CHANGE_ORDER_STATUSES = ['draft', 'sent', 'approved', 'rejected'] as const;
export type ChangeOrderStatus = (typeof CHANGE_ORDER_STATUSES)[number];
export const CHANGE_ORDER_DECISIONS = ['approved', 'rejected'] as const;
export type ChangeOrderDecision = (typeof CHANGE_ORDER_DECISIONS)[number];

/** One line of extra (positive rate) or removed (negative rate) work. */
export interface ChangeOrderLine {
  description: string;
  quantity: number;
  rateCents: number;
}

export interface ChangeOrderForTotals {
  id: string;
  number: string;
  status: string;
  lines: ChangeOrderLine[];
}

/** Parse a stored row's Json lines into the shape the totals and invoice merge use. */
export function changeOrderForTotals(row: {
  id: string;
  number: string;
  status: string;
  lines: unknown;
}): ChangeOrderForTotals {
  return {
    id: row.id,
    number: row.number,
    status: row.status,
    lines: changeOrderLineSchema.array().parse(row.lines),
  };
}

export function isChangeOrderStatus(value: string): value is ChangeOrderStatus {
  return (CHANGE_ORDER_STATUSES as readonly string[]).includes(value);
}

export function changeOrderLineAmountCents(line: ChangeOrderLine): number {
  return Math.round(line.quantity * line.rateCents);
}

/** Pre-tax change amount; negative when the change removes work. */
export function changeOrderAmountCents(lines: readonly ChangeOrderLine[]): number {
  return lines.reduce((sum, line) => sum + changeOrderLineAmountCents(line), 0);
}

/** Sequential per estimate: CO-1, CO-2, … (skips past the highest existing number). */
export function nextChangeOrderNumber(existing: readonly string[]): string {
  let highest = 0;
  for (const value of existing) {
    const match = /^CO-(\d+)$/i.exec(value.trim());
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  return `CO-${highest + 1}`;
}

/** Change orders only attach to an estimate the client already approved (and not yet invoiced). */
export function canAddChangeOrder(estimateStatus: string): boolean {
  return estimateStatus === 'accepted';
}

export function canSendChangeOrder(status: ChangeOrderStatus, estimateStatus: string): boolean {
  return (status === 'draft' || status === 'sent') && canAddChangeOrder(estimateStatus);
}

export function canDeleteChangeOrder(status: ChangeOrderStatus): boolean {
  return status === 'draft';
}

/** Final decision happens once, only while the change order is sent and the job is still open. */
export function resolveChangeOrderDecision(
  status: ChangeOrderStatus,
  estimateStatus: string,
  decision: ChangeOrderDecision,
): { kind: 'ok'; decision: ChangeOrderDecision } | { kind: 'already' } | { kind: 'closed' } {
  if (status !== 'sent') return { kind: 'already' };
  if (!canAddChangeOrder(estimateStatus)) return { kind: 'closed' };
  return { kind: 'ok', decision };
}

function centsToMoneyString(cents: number): string {
  return (Math.abs(cents) / 100).toFixed(2);
}

function quantityString(quantity: number): string {
  return String(Number(quantity.toFixed(4)));
}

function signedMoney(cents: number): string {
  const formatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
    Math.abs(cents) / 100,
  );
  return cents < 0 ? `-${formatted}` : formatted;
}

/**
 * Merge approved change orders into an invoice draft. Added work becomes extra
 * line items labelled "Change order CO-n: …". Removed work (negative lines)
 * cannot be a negative invoice line, so it becomes the invoice discount and is
 * itemised in the notes. Tax then applies the same way it did on the estimate.
 */
export function mergeChangeOrdersIntoDraft(
  draft: InvoiceDraft,
  changeOrders: readonly ChangeOrderForTotals[],
): { draft: InvoiceDraft; discountCents: number } {
  const approved = changeOrders
    .filter((order) => order.status === 'approved')
    .sort((a, b) => orderIndex(a.number) - orderIndex(b.number));
  const extraLines: InvoiceLineDraft[] = [];
  const creditNotes: string[] = [];
  let creditCents = 0;
  for (const order of approved) {
    order.lines.forEach((line, index) => {
      const label = `Change order ${order.number}: ${line.description.trim()}`;
      if (line.rateCents >= 0) {
        extraLines.push({
          id: `co-${order.id}-${index}`,
          description: label,
          quantity: quantityString(line.quantity),
          rate: centsToMoneyString(line.rateCents),
        });
      } else {
        const amount = Math.abs(changeOrderLineAmountCents(line));
        creditCents += amount;
        creditNotes.push(`${label} (${signedMoney(-amount)})`);
      }
    });
  }
  const lineItems = [...draft.lineItems, ...extraLines];
  const subtotalCents = calculateInvoiceTotals({ lineItems, taxRate: '0' }).subtotalCents;
  const discountCents = Math.min(creditCents, subtotalCents);
  const notes = creditNotes.length
    ? [draft.notes.trim(), `Change order credits:\n${creditNotes.join('\n')}`]
        .filter(Boolean)
        .join('\n\n')
    : draft.notes;
  return { draft: { ...draft, lineItems, notes }, discountCents };
}

function orderIndex(number: string): number {
  const match = /^CO-(\d+)$/i.exec(number.trim());
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

export function discountOption(discountCents: number): string {
  return discountCents > 0 ? centsToMoneyString(discountCents) : '';
}

/** Job total (tax included) after the given approved change orders. */
export function revisedJobTotalCents(
  draft: InvoiceDraft,
  changeOrders: readonly ChangeOrderForTotals[],
): number {
  const merged = mergeChangeOrdersIntoDraft(draft, changeOrders);
  return calculateInvoiceTotals(merged.draft, { discount: discountOption(merged.discountCents) })
    .totalCents;
}

/**
 * Totals shown to client and owner for one change order:
 * new total = estimate total + all approved change orders + this one.
 */
export function changeOrderTotals(input: {
  draft: InvoiceDraft;
  changeOrders: readonly ChangeOrderForTotals[];
  current: ChangeOrderForTotals;
}): {
  originalTotalCents: number;
  previousTotalCents: number;
  changeTotalCents: number;
  newTotalCents: number;
  taxRatePercent: number;
} {
  const others = input.changeOrders.filter(
    (order) => order.id !== input.current.id && order.status === 'approved',
  );
  const originalTotalCents = calculateInvoiceTotals(input.draft).totalCents;
  const previousTotalCents = revisedJobTotalCents(input.draft, others);
  const withCurrentCents = revisedJobTotalCents(input.draft, [
    ...others,
    { ...input.current, status: 'approved' },
  ]);
  return {
    originalTotalCents,
    previousTotalCents,
    changeTotalCents: withCurrentCents - previousTotalCents,
    // A declined change order leaves the job total where it was.
    newTotalCents: input.current.status === 'rejected' ? previousTotalCents : withCurrentCents,
    taxRatePercent: parsePercent(input.draft.taxRate) ?? 0,
  };
}

/** Rejects a change that would push the job below $0. */
export function validateChangeOrderAgainstJob(input: {
  draft: InvoiceDraft;
  changeOrders: readonly ChangeOrderForTotals[];
  lines: readonly ChangeOrderLine[];
}): string | null {
  const subtotal = calculateInvoiceTotals({
    lineItems: input.draft.lineItems,
    taxRate: '0',
  }).subtotalCents;
  const approvedSum = input.changeOrders
    .filter((order) => order.status === 'approved')
    .reduce((sum, order) => sum + changeOrderAmountCents(order.lines), 0);
  if (subtotal + approvedSum + changeOrderAmountCents(input.lines) < 0)
    return 'Removed work cannot be more than the job total.';
  return null;
}

/**
 * A change order may ask for a deposit only when it adds money to the job, and the deposit can
 * be at most the change amount (tax included). Returns an error message, or null when valid.
 */
export function validateChangeOrderDeposit(
  depositCents: number | null | undefined,
  changeTotalCents: number,
): string | null {
  if (depositCents === null || depositCents === undefined) return null;
  if (changeTotalCents <= 0) return 'A deposit can only be asked for when the change adds cost.';
  if (depositCents > changeTotalCents) return 'The deposit cannot be more than this change.';
  return null;
}
