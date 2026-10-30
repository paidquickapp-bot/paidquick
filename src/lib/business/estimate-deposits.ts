// @polsia:user-owned — direct freelancer-payment reporting for estimate deposits.
import 'server-only';

import { canonicalUrl } from '@/lib/business/canonical-url';
import { buildPaymentMethodOptions, paymentMethodLabel } from '@/lib/business/payment-links';
import type { EstimateDepositPayment, EstimateDepositReport } from '@/lib/contracts/estimate';
import { type PaymentMethodKey, paymentMethodKeySchema } from '@/lib/contracts/invoice-payments';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { estimateDepositReportedEmail } from '@/lib/email/templates';

type EstimateForDeposit = {
  id: string;
  userId: string;
  clientEmail: string;
  clientName: string;
  senderName: string;
  estimateNumber: string;
  status: string;
  depositCents: number | null;
  convertedHostedInvoiceId: string | null;
};

type ReportRecord = {
  id: string;
  estimateId: string;
  reportedAmountCents: number;
  method: string;
  note: string | null;
  status: string;
  reportedAt: Date;
  confirmedAt: Date | null;
};

function projectReport(report: ReportRecord): EstimateDepositReport {
  return {
    id: report.id,
    estimateId: report.estimateId,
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

function savedInstructions(settings: {
  stripePaymentLink: string | null;
  zelle: string | null;
  venmo: string | null;
  paypal: string | null;
  cashApp: string | null;
  squarePaymentLink: string | null;
  bankTransfer: string | null;
  check: string | null;
}) {
  return {
    stripePaymentLink: settings.stripePaymentLink,
    zelle: settings.zelle,
    venmo: settings.venmo,
    paypal: settings.paypal,
    cashApp: settings.cashApp,
    squarePaymentLink: settings.squarePaymentLink,
    bankTransfer: settings.bankTransfer,
    check: settings.check,
  };
}

export async function getEstimateDepositPayment(
  estimate: EstimateForDeposit,
): Promise<EstimateDepositPayment> {
  const [settings, report] = await Promise.all([
    prisma.invoicePaymentSettings.findUnique({ where: { userId: estimate.userId } }),
    prisma.estimateDepositReport.findUnique({ where: { estimateId: estimate.id } }),
  ]);
  const methods =
    estimate.depositCents === null || estimate.status === 'rejected'
      ? []
      : buildPaymentMethodOptions(
          savedInstructions(
            settings ?? {
              stripePaymentLink: null,
              zelle: null,
              venmo: null,
              paypal: null,
              cashApp: null,
              squarePaymentLink: null,
              bankTransfer: null,
              check: null,
            },
          ),
          estimate.depositCents,
          'USD',
          estimate.estimateNumber,
        );
  return { methods, report: report ? projectReport(report) : null };
}

function isSerializationConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2034';
}

export async function reportEstimateDeposit(input: {
  token: string;
  amountCents: number;
  method: PaymentMethodKey;
  note?: string;
}) {
  let result:
    | {
        kind: 'created' | 'existing';
        report: ReportRecord;
        ownerEmail: string;
        senderName: string;
        clientName: string;
        estimateNumber: string;
      }
    | { kind: 'missing' | 'conflict' | 'invalid-method' | 'invalid-amount'; message: string }
    | undefined;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      result = await prisma.$transaction(
        async (transaction) => {
          const estimate = await transaction.estimate.findUnique({ where: { token: input.token } });
          if (!estimate || !estimate.sentAt) {
            return { kind: 'missing' as const, message: 'Estimate not found.' };
          }
          if (estimate.status !== 'accepted') {
            return {
              kind: 'conflict' as const,
              message: 'Approve the estimate before reporting its deposit.',
            };
          }
          if (estimate.depositCents === null) {
            return { kind: 'conflict' as const, message: 'This estimate has no fixed deposit.' };
          }
          const existing = await transaction.estimateDepositReport.findUnique({
            where: { estimateId: estimate.id },
          });
          const owner = await transaction.user.findUnique({
            where: { id: estimate.userId },
            select: { email: true },
          });
          if (!owner) return { kind: 'missing' as const, message: 'Estimate owner not found.' };
          if (existing) {
            return {
              kind: 'existing' as const,
              report: existing,
              ownerEmail: owner.email,
              senderName: estimate.senderName,
              clientName: estimate.clientName,
              estimateNumber: estimate.estimateNumber,
            };
          }

          const settings = await transaction.invoicePaymentSettings.findUnique({
            where: { userId: estimate.userId },
          });
          const methods = buildPaymentMethodOptions(
            savedInstructions(
              settings ?? {
                stripePaymentLink: null,
                zelle: null,
                venmo: null,
                paypal: null,
                cashApp: null,
                squarePaymentLink: null,
                bankTransfer: null,
                check: null,
              },
            ),
            estimate.depositCents,
            'USD',
            estimate.estimateNumber,
          );
          if (!methods.some((method) => method.key === input.method)) {
            return {
              kind: 'invalid-method' as const,
              message: 'Choose one of the payment destinations shown on this estimate.',
            };
          }
          if (input.amountCents !== estimate.depositCents) {
            return {
              kind: 'invalid-amount' as const,
              message: 'The reported amount must match the fixed estimate deposit.',
            };
          }

          const report = await transaction.estimateDepositReport.create({
            data: {
              estimateId: estimate.id,
              userId: estimate.userId,
              ownerEmail: owner.email,
              clientEmail: estimate.clientEmail,
              reportedAmountCents: input.amountCents,
              method: input.method,
              note: input.note?.trim() || null,
            },
          });
          return {
            kind: 'created' as const,
            report,
            ownerEmail: owner.email,
            senderName: estimate.senderName,
            clientName: estimate.clientName,
            estimateNumber: estimate.estimateNumber,
          };
        },
        { isolationLevel: 'Serializable' },
      );
      break;
    } catch (error) {
      if (!isSerializationConflict(error) || attempt === 2) throw error;
    }
  }

  if (!result) return { kind: 'error' as const };
  if (result.kind === 'created') {
    try {
      await sendAcceptedEmail({
        to: result.ownerEmail,
        ...estimateDepositReportedEmail({
          senderName: result.senderName,
          clientName: result.clientName,
          estimateNumber: result.estimateNumber,
          amountCents: result.report.reportedAmountCents,
          currency: 'USD',
          method: paymentMethodLabel(input.method),
          dashboardUrl: canonicalUrl('/dashboard/estimates'),
        }),
      });
      await prisma.estimateDepositReport.updateMany({
        where: { id: result.report.id, notificationSentAt: null },
        data: { notificationSentAt: new Date(), notificationLastError: null },
      });
    } catch (error) {
      await prisma.estimateDepositReport.updateMany({
        where: { id: result.report.id },
        data: {
          notificationLastError: error instanceof Error ? error.message : 'Notification failed',
        },
      });
    }
  }
  return result;
}

export async function confirmEstimateDeposit(input: {
  estimateId: string;
  reportId: string;
  userId: string;
}) {
  return prisma.$transaction(
    async (transaction) => {
      const estimate = await transaction.estimate.findFirst({
        where: { id: input.estimateId, userId: input.userId },
      });
      if (!estimate) return { kind: 'missing' as const };
      const report = await transaction.estimateDepositReport.findFirst({
        where: { id: input.reportId, estimateId: estimate.id, userId: input.userId },
      });
      if (!report) return { kind: 'not-found' as const };
      if (report.status === 'confirmed') return { kind: 'already-confirmed' as const, report };
      if (estimate.depositCents === null || report.reportedAmountCents !== estimate.depositCents) {
        return { kind: 'conflict' as const };
      }
      const updated = await transaction.estimateDepositReport.updateMany({
        where: { id: report.id, status: 'reported' },
        data: { status: 'confirmed', confirmedAt: new Date() },
      });
      if (updated.count === 0) {
        const current = await transaction.estimateDepositReport.findUnique({
          where: { id: report.id },
        });
        return current?.status === 'confirmed'
          ? { kind: 'already-confirmed' as const, report: current }
          : { kind: 'conflict' as const };
      }
      const confirmed = await transaction.estimateDepositReport.findUniqueOrThrow({
        where: { id: report.id },
      });
      return { kind: 'confirmed' as const, report: confirmed };
    },
    { isolationLevel: 'Serializable' },
  );
}

export async function rejectEstimateDeposit(input: {
  estimateId: string;
  reportId: string;
  userId: string;
}) {
  return prisma.$transaction(
    async (transaction) => {
      const estimate = await transaction.estimate.findFirst({
        where: { id: input.estimateId, userId: input.userId },
      });
      if (!estimate) return { kind: 'missing' as const };
      const report = await transaction.estimateDepositReport.findFirst({
        where: { id: input.reportId, estimateId: estimate.id, userId: input.userId },
      });
      if (!report) return { kind: 'not-found' as const };
      if (report.status === 'rejected') return { kind: 'already-rejected' as const, report };
      if (report.status === 'confirmed') return { kind: 'conflict' as const };
      const updated = await transaction.estimateDepositReport.updateMany({
        where: { id: report.id, status: 'reported' },
        data: { status: 'rejected' },
      });
      if (updated.count === 0) {
        const current = await transaction.estimateDepositReport.findUnique({
          where: { id: report.id },
        });
        return current?.status === 'rejected'
          ? { kind: 'already-rejected' as const, report: current }
          : { kind: 'conflict' as const };
      }
      const rejected = await transaction.estimateDepositReport.findUniqueOrThrow({
        where: { id: report.id },
      });
      return { kind: 'rejected' as const, report: rejected };
    },
    { isolationLevel: 'Serializable' },
  );
}

export function projectEstimateDepositReportForResponse(report: ReportRecord | null) {
  return report ? projectReport(report) : null;
}
