// @polsia:user-owned — server-only change-order persistence, delivery, and public decisions.
import 'server-only';

import { randomBytes } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { withTransientDatabaseRetry } from '@/lib/business/api-reliability';
import { canonicalUrl } from '@/lib/business/canonical-url';
import {
  type ChangeOrderDecision,
  type ChangeOrderForTotals,
  type ChangeOrderStatus,
  canAddChangeOrder,
  canDeleteChangeOrder,
  canSendChangeOrder,
  changeOrderAmountCents,
  changeOrderForTotals,
  changeOrderLineAmountCents,
  changeOrderTotals,
  isChangeOrderStatus,
  nextChangeOrderNumber,
  resolveChangeOrderDecision,
  revisedJobTotalCents,
  validateChangeOrderAgainstJob,
  validateChangeOrderDeposit,
} from '@/lib/business/change-order';
import {
  type ChangeOrderDepositReportRecord,
  getChangeOrderDepositPayment,
  projectChangeOrderDepositReport,
} from '@/lib/business/change-order-deposits';
import { resolveEstimateSenderName } from '@/lib/business/estimate';
import { calculateInvoiceTotals, type InvoiceDraft, parsePercent } from '@/lib/business/invoice';
import { releaseTrialUsage, reserveTrialUsage } from '@/lib/business/pro-trial-usage';
import {
  resolveSavedClientRecipient,
  SavedClientRecipientUnavailableError,
} from '@/lib/business/saved-client-recipient';
import type {
  ChangeOrderCreateRequest,
  ChangeOrderItem,
  ChangeOrderListResponse,
  ChangeOrderPublicResponse,
} from '@/lib/contracts/change-order';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import { estimateDraftSchema } from '@/lib/contracts/estimate';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { changeOrderEmail } from '@/lib/email/templates';

type ChangeOrderRow = {
  id: string;
  userId: string;
  estimateId: string;
  number: string;
  language: string;
  reason: string;
  lines: unknown;
  amountCents: number;
  depositCents?: number | null;
  token: string;
  status: string;
  sentAt: Date | null;
  firstViewedAt: Date | null;
  decisionAt: Date | null;
  createdAt: Date;
};

type EstimateRow = {
  id: string;
  userId: string;
  status: string;
  estimateNumber: string;
  senderName: string;
  clientName: string;
  clientEmail: string;
  savedClientId: string | null;
  language: string;
  draft: unknown;
};

function createToken(): string {
  return randomBytes(32).toString('base64url');
}

function languageOf(value: string): DocumentLanguage {
  return value === 'es' ? 'es' : 'en';
}

function statusOf(value: string): ChangeOrderStatus {
  if (!isChangeOrderStatus(value)) throw new Error('Stored change order status is invalid.');
  return value;
}

function estimateDraftOf(estimate: { draft: unknown }): InvoiceDraft {
  const stored = estimate.draft as { draft?: unknown } | null;
  return estimateDraftSchema.parse(stored?.draft);
}

function totalsInput(row: ChangeOrderRow): ChangeOrderForTotals {
  return changeOrderForTotals(row);
}

export function changeOrderReviewUrl(token: string): string {
  return canonicalUrl(`/change-order/${token}`);
}

function projectOwnerChangeOrder(
  row: ChangeOrderRow,
  draft: InvoiceDraft,
  all: readonly ChangeOrderForTotals[],
  depositReport: ChangeOrderDepositReportRecord | null = null,
): ChangeOrderItem {
  const current = totalsInput(row);
  const totals = changeOrderTotals({ draft, changeOrders: all, current });
  return {
    id: row.id,
    estimateId: row.estimateId,
    number: row.number,
    language: languageOf(row.language),
    reason: row.reason,
    lines: current.lines,
    amountCents: row.amountCents,
    changeTotalCents: totals.changeTotalCents,
    depositCents: row.depositCents ?? null,
    depositReport: depositReport ? projectChangeOrderDepositReport(depositReport) : null,
    status: statusOf(row.status),
    reviewUrl: changeOrderReviewUrl(row.token),
    sentAt: row.sentAt?.toISOString() ?? null,
    firstViewedAt: row.firstViewedAt?.toISOString() ?? null,
    decisionAt: row.decisionAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

async function findOwnedEstimate(estimateId: string, userId: string): Promise<EstimateRow | null> {
  return prisma.estimate.findFirst({ where: { id: estimateId, userId } });
}

async function changeOrdersFor(estimateId: string): Promise<ChangeOrderRow[]> {
  return prisma.changeOrder.findMany({
    where: { estimateId },
    orderBy: { createdAt: 'asc' },
  });
}

export async function listChangeOrders(input: {
  estimateId: string;
  userId: string;
}): Promise<{ kind: 'missing' } | { kind: 'ok'; response: ChangeOrderListResponse }> {
  const estimate = await findOwnedEstimate(input.estimateId, input.userId);
  if (!estimate) return { kind: 'missing' };
  const rows = (await changeOrdersFor(estimate.id)).filter((row) => row.userId === input.userId);
  const draft = estimateDraftOf(estimate);
  const all = rows.map(totalsInput);
  const withDeposit = rows.filter((row) => row.depositCents != null).map((row) => row.id);
  const reports: ChangeOrderDepositReportRecord[] = withDeposit.length
    ? await prisma.changeOrderDepositReport.findMany({
        where: { changeOrderId: { in: withDeposit }, userId: input.userId },
      })
    : [];
  const reportByChangeOrder = new Map(reports.map((report) => [report.changeOrderId, report]));
  return {
    kind: 'ok',
    response: {
      estimateId: estimate.id,
      estimateNumber: estimate.estimateNumber,
      estimateStatus: estimate.status,
      clientName: estimate.clientName,
      clientEmail: estimate.clientEmail,
      originalTotalCents: calculateInvoiceTotals(draft).totalCents,
      revisedTotalCents: revisedJobTotalCents(draft, all),
      revisedSubtotalCents:
        calculateInvoiceTotals({ lineItems: draft.lineItems, taxRate: '0' }).subtotalCents +
        all
          .filter((order) => order.status === 'approved')
          .reduce((sum, order) => sum + changeOrderAmountCents(order.lines), 0),
      taxRatePercent: parsePercent(draft.taxRate) ?? 0,
      items: rows.map((row) =>
        projectOwnerChangeOrder(row, draft, all, reportByChangeOrder.get(row.id) ?? null),
      ),
    },
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

export async function createChangeOrder(input: {
  estimateId: string;
  userId: string;
  request: ChangeOrderCreateRequest;
}): Promise<
  | { kind: 'missing' }
  | { kind: 'conflict' }
  | { kind: 'invalid'; message: string }
  | { kind: 'created'; item: ChangeOrderItem }
> {
  const estimate = await findOwnedEstimate(input.estimateId, input.userId);
  if (!estimate) return { kind: 'missing' };
  if (!canAddChangeOrder(estimate.status)) return { kind: 'conflict' };
  const draft = estimateDraftOf(estimate);
  const lines = input.request.lines;
  const existing = await changeOrdersFor(estimate.id);
  const invalid = validateChangeOrderAgainstJob({
    draft,
    changeOrders: existing.map(totalsInput),
    lines,
  });
  if (invalid) return { kind: 'invalid', message: invalid };
  const depositCents = input.request.depositCents ?? null;
  if (depositCents !== null) {
    const preview = changeOrderTotals({
      draft,
      changeOrders: existing.map(totalsInput),
      current: { id: 'new', number: 'new', status: 'draft', lines },
    });
    const depositProblem = validateChangeOrderDeposit(depositCents, preview.changeTotalCents);
    if (depositProblem) return { kind: 'invalid', message: depositProblem };
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const created: ChangeOrderRow = await withTransientDatabaseRetry(() =>
        prisma.$transaction(
          async (transaction) => {
            const numbers = await transaction.changeOrder.findMany({
              where: { estimateId: estimate.id },
              select: { number: true },
            });
            return transaction.changeOrder.create({
              data: {
                userId: input.userId,
                estimateId: estimate.id,
                number: nextChangeOrderNumber(numbers.map((row: { number: string }) => row.number)),
                language: input.request.language ?? languageOf(estimate.language),
                reason: input.request.reason,
                lines: lines as unknown as Prisma.InputJsonValue,
                amountCents: changeOrderAmountCents(lines),
                depositCents,
                token: createToken(),
                status: 'draft',
              },
            });
          },
          { isolationLevel: 'Serializable' },
        ),
      );
      const all = [...existing, created].map(totalsInput);
      return { kind: 'created', item: projectOwnerChangeOrder(created, draft, all) };
    } catch (error) {
      if (!isUniqueViolation(error) || attempt === 2) throw error;
    }
  }
  throw new Error('Unable to number the change order.');
}

export async function deleteChangeOrder(input: {
  estimateId: string;
  changeOrderId: string;
  userId: string;
}): Promise<{ kind: 'missing' } | { kind: 'conflict' } | { kind: 'deleted' }> {
  const row: ChangeOrderRow | null = await prisma.changeOrder.findFirst({
    where: { id: input.changeOrderId, estimateId: input.estimateId, userId: input.userId },
  });
  if (!row) return { kind: 'missing' };
  if (!canDeleteChangeOrder(statusOf(row.status))) return { kind: 'conflict' };
  const deleted = await prisma.changeOrder.deleteMany({
    where: { id: row.id, userId: input.userId, status: 'draft' },
  });
  return deleted.count > 0 ? { kind: 'deleted' } : { kind: 'conflict' };
}

export async function sendChangeOrder(input: {
  estimateId: string;
  changeOrderId: string;
  userId: string;
  delivery: { delivery: 'email'; confirmedRecipient: string } | { delivery: 'link' };
}): Promise<
  | { kind: 'missing' }
  | { kind: 'conflict' }
  | { kind: 'recipient-changed'; recipient: string }
  | { kind: 'recipient-unavailable'; message: string }
  | { kind: 'sent'; item: ChangeOrderItem; emailed: boolean }
> {
  const estimate = await findOwnedEstimate(input.estimateId, input.userId);
  if (!estimate) return { kind: 'missing' };
  const rows = await changeOrdersFor(estimate.id);
  const row = rows.find((item) => item.id === input.changeOrderId && item.userId === input.userId);
  if (!row) return { kind: 'missing' };
  if (!canSendChangeOrder(statusOf(row.status), estimate.status)) return { kind: 'conflict' };
  const draft = estimateDraftOf(estimate);
  const all = rows.map(totalsInput);

  let emailed = false;
  if (input.delivery.delivery === 'email') {
    let recipient: Awaited<ReturnType<typeof resolveSavedClientRecipient>>;
    try {
      recipient = await resolveSavedClientRecipient({
        userId: input.userId,
        clientName: estimate.clientName,
        snapshotEmail: estimate.clientEmail,
        savedClientId: estimate.savedClientId,
      });
    } catch (error) {
      if (error instanceof SavedClientRecipientUnavailableError)
        return { kind: 'recipient-unavailable', message: error.message };
      throw error;
    }
    if (recipient.email !== input.delivery.confirmedRecipient) {
      return { kind: 'recipient-changed', recipient: recipient.email };
    }
    const totals = changeOrderTotals({ draft, changeOrders: all, current: totalsInput(row) });
    const reservation = await reserveTrialUsage(input.userId, 'send', {
      alreadySent: row.sentAt !== null,
    });
    try {
      await sendAcceptedEmail({
        to: recipient.email,
        ...changeOrderEmail({
          senderName: resolveEstimateSenderName(draft.businessName, estimate.senderName),
          clientName: estimate.clientName,
          estimateNumber: estimate.estimateNumber,
          changeOrderNumber: row.number,
          changeTotalCents: totals.changeTotalCents,
          newTotalCents: totals.newTotalCents,
          reviewUrl: changeOrderReviewUrl(row.token),
          language: languageOf(row.language),
          depositCents: row.depositCents ?? null,
        }),
      });
      emailed = true;
    } catch (error) {
      await releaseTrialUsage(reservation);
      throw error;
    }
  }

  const sentAt = row.sentAt ?? new Date();
  const updated = await prisma.changeOrder.updateMany({
    where: { id: row.id, status: { in: ['draft', 'sent'] } },
    data: { status: 'sent', sentAt },
  });
  if (updated.count === 0) return { kind: 'conflict' };
  const current: ChangeOrderRow = { ...row, status: 'sent', sentAt };
  const nextAll = all.map((order) => (order.id === row.id ? { ...order, status: 'sent' } : order));
  return { kind: 'sent', item: projectOwnerChangeOrder(current, draft, nextAll), emailed };
}

export async function markChangeOrderViewed(token: string): Promise<ChangeOrderRow | null> {
  const row: ChangeOrderRow | null = await prisma.changeOrder.findUnique({ where: { token } });
  if (!row || !row.sentAt) return null;
  if (!row.firstViewedAt) {
    return prisma.changeOrder.update({
      where: { id: row.id },
      data: { firstViewedAt: new Date() },
    });
  }
  return row;
}

export async function projectPublicChangeOrder(
  row: ChangeOrderRow,
): Promise<ChangeOrderPublicResponse | null> {
  if (!row.sentAt) return null;
  const estimate: EstimateRow | null = await prisma.estimate.findFirst({
    where: { id: row.estimateId, userId: row.userId },
  });
  if (!estimate) return null;
  const draft = estimateDraftOf(estimate);
  const rows = await changeOrdersFor(estimate.id);
  const current = totalsInput(row);
  const totals = changeOrderTotals({ draft, changeOrders: rows.map(totalsInput), current });
  const status = statusOf(row.status);
  const depositCents = row.depositCents ?? null;
  const depositPayment = await getChangeOrderDepositPayment({
    changeOrder: { id: row.id, userId: row.userId, number: row.number, status, depositCents },
    estimateNumber: estimate.estimateNumber,
  });
  return {
    id: row.id,
    language: languageOf(row.language),
    number: row.number,
    reason: row.reason,
    lines: current.lines.map((line) => ({
      ...line,
      amountCents: changeOrderLineAmountCents(line),
    })),
    status,
    closed: status === 'sent' && !canAddChangeOrder(estimate.status),
    senderName: resolveEstimateSenderName(draft.businessName, estimate.senderName),
    clientName: estimate.clientName,
    estimateNumber: estimate.estimateNumber,
    originalTotalCents: totals.originalTotalCents,
    previousTotalCents: totals.previousTotalCents,
    changeTotalCents: totals.changeTotalCents,
    newTotalCents: totals.newTotalCents,
    taxRatePercent: totals.taxRatePercent,
    sentAt: row.sentAt.toISOString(),
    decisionAt: row.decisionAt?.toISOString() ?? null,
    depositCents,
    depositPayment,
    invoiced: estimate.status === 'converted',
  };
}

export async function decideChangeOrder(
  token: string,
  decision: ChangeOrderDecision,
): Promise<
  | { kind: 'missing' }
  | { kind: 'already' }
  | { kind: 'closed' }
  | { kind: ChangeOrderDecision; changeOrderId: string; decisionAt: Date }
> {
  const row: ChangeOrderRow | null = await prisma.changeOrder.findUnique({ where: { token } });
  if (!row || !row.sentAt) return { kind: 'missing' };
  const estimate: { status: string } | null = await prisma.estimate.findFirst({
    where: { id: row.estimateId, userId: row.userId },
    select: { status: true },
  });
  if (!estimate) return { kind: 'missing' };
  const resolved = resolveChangeOrderDecision(statusOf(row.status), estimate.status, decision);
  if (resolved.kind !== 'ok') return resolved;
  const decisionAt = new Date();
  const updated = await prisma.changeOrder.updateMany({
    where: { id: row.id, status: 'sent' },
    data: { status: decision, decisionAt },
  });
  if (updated.count === 0) return { kind: 'already' };
  return { kind: decision, changeOrderId: row.id, decisionAt };
}
