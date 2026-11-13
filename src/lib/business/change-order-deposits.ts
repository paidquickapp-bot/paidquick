// @polsia:user-owned — direct-payment deposits on approved change orders (client reports, owner
// confirms). Mirrors estimate deposits: money goes straight to the contractor's own Venmo, Cash
// App, PayPal, Zelle and so on; PaidQuick only records what the client says they paid.
import 'server-only';

import { canonicalUrl } from '@/lib/business/canonical-url';
import { buildPaymentMethodOptions, paymentMethodLabel } from '@/lib/business/payment-links';
import type {
  ChangeOrderDepositPayment,
  ChangeOrderDepositReport,
} from '@/lib/contracts/change-order';
import { type PaymentMethodKey, paymentMethodKeySchema } from '@/lib/contracts/invoice-payments';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { changeOrderDepositReportedEmail } from '@/lib/email/templates';

export type ChangeOrderDepositReportRecord = {
  id: string;
  changeOrderId: string;
  reportedAmountCents: number;
  method: string;
  note: string | null;
  status: string;
  reportedAt: Date;
  confirmedAt: Date | null;
};

type PaymentSettings = {
  stripePaymentLink: string | null;
  zelle: string | null;
  venmo: string | null;
  paypal: string | null;
  cashApp: string | null;
  squarePaymentLink: string | null;
  bankTransfer: string | null;
  check: string | null;
};

const NO_SETTINGS: PaymentSettings = {
  stripePaymentLink: null,
  zelle: null,
  venmo: null,
  paypal: null,
  cashApp: null,
  squarePaymentLink: null,
  bankTransfer: null,
  check: null,
};

function savedInstructions(settings: PaymentSettings | null): PaymentSettings {
  const source = settings ?? NO_SETTINGS;
  return {
    stripePaymentLink: source.stripePaymentLink,
    zelle: source.zelle,
    venmo: source.venmo,
    paypal: source.paypal,
    cashApp: source.cashApp,
    squarePaymentLink: source.squarePaymentLink,
    bankTransfer: source.bankTransfer,
    check: source.check,
  };
}

function depositReference(estimateNumber: string, changeOrderNumber: string): string {
  return `${estimateNumber} ${changeOrderNumber}`;
}

export function projectChangeOrderDepositReport(
  report: ChangeOrderDepositReportRecord,
): ChangeOrderDepositReport {
  return {
    id: report.id,
    changeOrderId: report.changeOrderId,
    reportedAmountCents: report.reportedAmountCents,
    method: paymentMethodKeySchema.parse(report.method),
    note: report.note,
    status:
      report.status === 'confirmed'
        ? 'confirmed'
        : report.status === 'rejected'
          ? 'rejected'
          : 'reported',
    reportedAt: report.reportedAt.toISOString(),
    confirmedAt: report.confirmedAt?.toISOString() ?? null,
  };
}

/** Pay buttons and the client's report for one change order (empty when no deposit applies). */
export async function getChangeOrderDepositPayment(input: {
  changeOrder: {
    id: string;
    userId: string;
    number: string;
    status: string;
    depositCents: number | null;
  };
  estimateNumber: string;
}): Promise<ChangeOrderDepositPayment> {
  const { changeOrder } = input;
  if (changeOrder.depositCents === null || changeOrder.status === 'rejected') {
    const report = await prisma.changeOrderDepositReport.findUnique({
      where: { changeOrderId: changeOrder.id },
    });
    return { methods: [], report: report ? projectChangeOrderDepositReport(report) : null };
  }
  const [settings, report] = await Promise.all([
    prisma.invoicePaymentSettings.findUnique({ where: { userId: changeOrder.userId } }),
    prisma.changeOrderDepositReport.findUnique({ where: { changeOrderId: changeOrder.id } }),
  ]);
  return {
    methods: buildPaymentMethodOptions(
      savedInstructions(settings),
      changeOrder.depositCents,
      'USD',
      depositReference(input.estimateNumber, changeOrder.number),
    ),
    report: report ? projectChangeOrderDepositReport(report) : null,
  };
}

function isSerializationConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2034';
}

type ReportResult =
  | {
      kind: 'created' | 'existing';
      report: ChangeOrderDepositReportRecord;
      ownerEmail: string;
      senderName: string;
      clientName: string;
      estimateNumber: string;
      changeOrderNumber: string;
    }
  | { kind: 'missing' | 'conflict' | 'invalid-method' | 'invalid-amount'; message: string };

/** The client says they paid the change order deposit. One report per change order. */
export async function reportChangeOrderDeposit(input: {
  token: string;
  amountCents: number;
  method: PaymentMethodKey;
  note?: string;
}): Promise<ReportResult | { kind: 'error' }> {
  let result: ReportResult | undefined;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      result = await prisma.$transaction(
        async (transaction): Promise<ReportResult> => {
          const changeOrder = await transaction.changeOrder.findUnique({
            where: { token: input.token },
          });
          if (!changeOrder || !changeOrder.sentAt) {
            return { kind: 'missing', message: 'Change order not found.' };
          }
          if (changeOrder.status !== 'approved') {
            return {
              kind: 'conflict',
              message: 'Approve the change order before reporting its deposit.',
            };
          }
          if (changeOrder.depositCents === null) {
            return { kind: 'conflict', message: 'This change order has no deposit.' };
          }
          const estimate = await transaction.estimate.findFirst({
            where: { id: changeOrder.estimateId, userId: changeOrder.userId },
          });
          if (!estimate) return { kind: 'missing', message: 'Change order not found.' };
          const owner = await transaction.user.findUnique({
            where: { id: changeOrder.userId },
            select: { email: true },
          });
          if (!owner) return { kind: 'missing', message: 'Change order owner not found.' };
          const existing = await transaction.changeOrderDepositReport.findUnique({
            where: { changeOrderId: changeOrder.id },
          });
          const context = {
            ownerEmail: owner.email,
            senderName: estimate.senderName,
            clientName: estimate.clientName,
            estimateNumber: estimate.estimateNumber,
            changeOrderNumber: changeOrder.number,
          };
          if (existing) return { kind: 'existing', report: existing, ...context };
          if (estimate.status !== 'accepted') {
            return {
              kind: 'conflict',
              message: 'This job was already invoiced. Pay the deposit on the invoice instead.',
            };
          }
          const settings = await transaction.invoicePaymentSettings.findUnique({
            where: { userId: changeOrder.userId },
          });
          const methods = buildPaymentMethodOptions(
            savedInstructions(settings),
            changeOrder.depositCents,
            'USD',
            depositReference(estimate.estimateNumber, changeOrder.number),
          );
          if (!methods.some((method) => method.key === input.method)) {
            return {
              kind: 'invalid-method',
              message: 'Choose one of the payment destinations shown on this change order.',
            };
          }
          if (input.amountCents !== changeOrder.depositCents) {
            return {
              kind: 'invalid-amount',
              message: 'The reported amount must match the change order deposit.',
            };
          }
          const report = await transaction.changeOrderDepositReport.create({
            data: {
              changeOrderId: changeOrder.id,
              userId: changeOrder.userId,
              ownerEmail: owner.email,
              clientEmail: estimate.clientEmail,
              reportedAmountCents: input.amountCents,
              method: input.method,
              note: input.note?.trim() || null,
            },
          });
          return { kind: 'created', report, ...context };
        },
        { isolationLevel: 'Serializable' },
      );
      break;
    } catch (error) {
      if (!isSerializationConflict(error) || attempt === 2) throw error;
    }
  }

  if (!result) return { kind: 'error' };
  if (result.kind === 'created') {
    try {
      await sendAcceptedEmail({
        to: result.ownerEmail,
        ...changeOrderDepositReportedEmail({
          senderName: result.senderName,
          clientName: result.clientName,
          estimateNumber: result.estimateNumber,
          changeOrderNumber: result.changeOrderNumber,
          amountCents: result.report.reportedAmountCents,
          method: paymentMethodLabel(input.method),
          dashboardUrl: canonicalUrl('/dashboard/estimates'),
        }),
      });
      await prisma.changeOrderDepositReport.updateMany({
        where: { id: result.report.id, notificationSentAt: null },
        data: { notificationSentAt: new Date(), notificationLastError: null },
      });
    } catch (error) {
      await prisma.changeOrderDepositReport.updateMany({
        where: { id: result.report.id },
        data: {
          notificationLastError: error instanceof Error ? error.message : 'Notification failed',
        },
      });
    }
  }
  return result;
}

type DecisionInput = {
  estimateId: string;
  changeOrderId: string;
  reportId: string;
  userId: string;
};

async function findOwnedReport(
  transaction: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  input: DecisionInput,
) {
  const changeOrder = await transaction.changeOrder.findFirst({
    where: { id: input.changeOrderId, estimateId: input.estimateId, userId: input.userId },
  });
  if (!changeOrder) return { kind: 'missing' as const };
  const report = await transaction.changeOrderDepositReport.findFirst({
    where: { id: input.reportId, changeOrderId: changeOrder.id, userId: input.userId },
  });
  if (!report) return { kind: 'not-found' as const };
  return { kind: 'found' as const, changeOrder, report };
}

/** The contractor checked their payment app and confirms the deposit arrived. */
export async function confirmChangeOrderDeposit(input: DecisionInput) {
  return prisma.$transaction(
    async (transaction) => {
      const found = await findOwnedReport(transaction, input);
      if (found.kind !== 'found') return found;
      const { changeOrder, report } = found;
      if (report.status === 'confirmed') return { kind: 'already-confirmed' as const, report };
      if (
        report.status !== 'reported' ||
        changeOrder.depositCents === null ||
        report.reportedAmountCents !== changeOrder.depositCents
      ) {
        return { kind: 'conflict' as const };
      }
      const updated = await transaction.changeOrderDepositReport.updateMany({
        where: { id: report.id, status: 'reported' },
        data: { status: 'confirmed', confirmedAt: new Date() },
      });
      if (updated.count === 0) return { kind: 'conflict' as const };
      const confirmed = await transaction.changeOrderDepositReport.findUniqueOrThrow({
        where: { id: report.id },
      });
      return { kind: 'confirmed' as const, report: confirmed };
    },
    { isolationLevel: 'Serializable' },
  );
}

/** The contractor did not receive the reported deposit. */
export async function rejectChangeOrderDeposit(input: DecisionInput) {
  return prisma.$transaction(
    async (transaction) => {
      const found = await findOwnedReport(transaction, input);
      if (found.kind !== 'found') return found;
      const { report } = found;
      if (report.status === 'rejected') return { kind: 'already-rejected' as const, report };
      if (report.status === 'confirmed') return { kind: 'conflict' as const };
      const updated = await transaction.changeOrderDepositReport.updateMany({
        where: { id: report.id, status: 'reported' },
        data: { status: 'rejected' },
      });
      if (updated.count === 0) return { kind: 'conflict' as const };
      const rejected = await transaction.changeOrderDepositReport.findUniqueOrThrow({
        where: { id: report.id },
      });
      return { kind: 'rejected' as const, report: rejected };
    },
    { isolationLevel: 'Serializable' },
  );
}
