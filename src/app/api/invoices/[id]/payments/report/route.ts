// @polsia:user-owned — public hosted-invoice payment report API.
import 'server-only';

import { NextResponse } from 'next/server';
import { canonicalUrl } from '@/lib/business/canonical-url';
import { isFreePlanInvoice } from '@/lib/business/free-account';
import {
  getHostedInvoiceFinancials,
  requestedPaymentAmount,
} from '@/lib/business/hosted-invoice-financials';
import { getInvoiceCurrency } from '@/lib/business/invoice-currency';
import {
  calculateAvailableBalance,
  summarizePayments,
  validatePaymentAmount,
} from '@/lib/business/invoice-payments';
import { projectInvoiceStatus } from '@/lib/business/invoice-status';
import { paymentMethodLabel } from '@/lib/business/payment-links';
import { ownerHasProAccess } from '@/lib/business/pro-access';
import {
  paymentReportMethodSchema,
  paymentReportRequestSchema,
  paymentReportResponseSchema,
  paymentStatusSchema,
} from '@/lib/contracts/invoice-payments';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { paymentReportedEmail } from '@/lib/email/templates';
import { documentSpecSchema } from '@/lib/pdf/schema';

export const dynamic = 'force-dynamic';

function isSerializationConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2034';
}

function methodLabel(method: string): string {
  const parsed = paymentReportMethodSchema.safeParse(method);
  return parsed.success ? paymentMethodLabel(parsed.data) : method;
}

function validationResponse(message: string, status = 409) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: token } = await params;
  const invoice = await prisma.hostedInvoice.findUnique({ where: { token } });
  if (!invoice) return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  // Pay buttons and "I've paid" reports are Pro; a free account's invoice link is read-only.
  if (isFreePlanInvoice(invoice.sourceDraft) && !(await ownerHasProAccess(invoice.userId))) {
    return NextResponse.json(
      { error: 'Online payment is not available for this invoice.' },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a valid JSON body.' }, { status: 400 });
  }
  const parsed = paymentReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        errors: Object.fromEntries(
          parsed.error.issues.map((issue) => [issue.path.join('.'), issue.message]),
        ),
      },
      { status: 400 },
    );
  }
  const document = documentSpecSchema.safeParse(invoice.documentSpec);
  if (!document.success) {
    return NextResponse.json({ error: 'This hosted invoice is unavailable.' }, { status: 404 });
  }

  const financials = await getHostedInvoiceFinancials(invoice);
  const current = financials.payments;
  const dueDate = document.data.meta?.find((row) => row.label === 'Due date')?.value ?? '';
  const currency = getInvoiceCurrency(invoice.sourceDraft);
  const methods = current.methods;
  let transactionResult:
    | {
        kind: 'existing' | 'created';
        report: {
          id: string;
          invoiceId: string;
          reportedAmountCents: number;
          method: string;
          note: string | null;
          status: string;
          reportedAt: Date;
          confirmedAt: Date | null;
          notificationSentAt: Date | null;
          ownerEmail: string;
        };
      }
    | { kind: 'invalid-method' | 'invalid-amount'; message: string }
    | undefined;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      transactionResult = await prisma.$transaction(
        async (transaction) => {
          const existing = await transaction.invoicePaymentReport.findFirst({
            where: { invoiceId: invoice.id, status: 'reported' },
            orderBy: [{ reportedAt: 'desc' }, { id: 'desc' }],
          });
          if (existing) return { kind: 'existing' as const, report: existing };

          if (!methods.some((method) => method.key === parsed.data.method)) {
            return {
              kind: 'invalid-method' as const,
              message: 'Choose one of the payment destinations shown on this invoice.',
            };
          }

          const [onlinePayments, offlinePayments, confirmedReports] = await Promise.all([
            transaction.invoicePayment.findMany({
              where: { invoiceId: invoice.id },
              select: { amountCents: true, status: true },
            }),
            transaction.invoiceOfflinePayment.findMany({
              where: { invoiceId: invoice.id },
              select: { amountCents: true },
            }),
            transaction.invoicePaymentReport.findMany({
              where: { invoiceId: invoice.id, status: 'confirmed' },
            }),
          ]);
          const settledPayments = [
            ...onlinePayments.map((payment) => ({
              amountCents: payment.amountCents,
              status: paymentStatusSchema.parse(payment.status),
            })),
            ...offlinePayments.map((payment) => ({
              amountCents: payment.amountCents,
              status: 'succeeded' as const,
            })),
            ...confirmedReports.map((report) => ({
              amountCents: report.reportedAmountCents,
              status: 'succeeded' as const,
            })),
          ];
          const summary = summarizePayments(financials.totalCents, settledPayments);
          const availableCents = calculateAvailableBalance(
            summary.totalCents,
            summary.paidCents,
            summary.pendingCents,
          );
          const amountCents =
            parsed.data.amountCents ??
            requestedPaymentAmount(financials.paymentRequest, availableCents);
          const duplicateConfirmedReport = confirmedReports.find(
            (report) => report.reportedAmountCents === amountCents,
          );
          if (duplicateConfirmedReport) {
            return { kind: 'existing' as const, report: duplicateConfirmedReport };
          }
          const paymentError = validatePaymentAmount(
            amountCents,
            summary.totalCents,
            summary.paidCents,
            summary.pendingCents,
          );
          if (paymentError) {
            return { kind: 'invalid-amount' as const, message: paymentError };
          }

          const owner = await transaction.user.findUnique({
            where: { id: invoice.userId },
            select: { email: true },
          });
          if (!owner) {
            return { kind: 'invalid-amount' as const, message: 'Invoice owner not found.' };
          }
          const report = await transaction.invoicePaymentReport.create({
            data: {
              invoiceId: invoice.id,
              userId: invoice.userId,
              ownerEmail: owner.email,
              clientEmail: invoice.clientEmail,
              reportedAmountCents: amountCents,
              method: parsed.data.method,
              note: parsed.data.note?.trim() || null,
            },
          });
          return { kind: 'created' as const, report };
        },
        { isolationLevel: 'Serializable' },
      );
      break;
    } catch (error) {
      if (!isSerializationConflict(error) || attempt === 2) throw error;
    }
  }

  if (!transactionResult) {
    return validationResponse('Unable to record this payment report right now.', 503);
  }
  if (transactionResult.kind === 'invalid-method') {
    return validationResponse(transactionResult.message, 400);
  }
  if (transactionResult.kind === 'invalid-amount') {
    return validationResponse(transactionResult.message, 409);
  }
  if (!('report' in transactionResult)) {
    return validationResponse('Unable to record this payment report right now.', 503);
  }

  const report = transactionResult.report;
  if (report.status === 'reported' && !report.notificationSentAt) {
    try {
      await sendAcceptedEmail({
        to: report.ownerEmail,
        ...paymentReportedEmail({
          senderName: invoice.senderName,
          clientName: invoice.clientName,
          invoiceNumber: invoice.invoiceNumber,
          amountCents: report.reportedAmountCents,
          currency,
          method: methodLabel(report.method),
          dashboardUrl: canonicalUrl('/dashboard/payments'),
        }),
      });
      await prisma.invoicePaymentReport.updateMany({
        where: { id: report.id, notificationSentAt: null },
        data: { notificationSentAt: new Date(), notificationLastError: null },
      });
    } catch (error) {
      await prisma.invoicePaymentReport.updateMany({
        where: { id: report.id },
        data: {
          notificationLastError: error instanceof Error ? error.message : 'Notification failed',
        },
      });
    }
  }

  const result = (await getHostedInvoiceFinancials(invoice)).payments;
  const responseReport =
    transactionResult.kind === 'existing' && transactionResult.report.status === 'confirmed'
      ? {
          id: transactionResult.report.id,
          invoiceId: transactionResult.report.invoiceId,
          reportedAmountCents: transactionResult.report.reportedAmountCents,
          method: transactionResult.report.method,
          note: transactionResult.report.note,
          status: 'confirmed' as const,
          reportedAt: transactionResult.report.reportedAt.toISOString(),
          confirmedAt: transactionResult.report.confirmedAt?.toISOString() ?? null,
        }
      : result.report;
  return NextResponse.json(
    paymentReportResponseSchema.parse({
      report: responseReport,
      summary: result.summary,
      status: projectInvoiceStatus({
        sentAt: invoice.sentAt,
        firstViewedAt: invoice.firstViewedAt,
        dueDate,
        summary: result.summary,
        reportStatus: result.report?.status === 'reported' ? 'reported' : null,
      }),
    }),
    { status: transactionResult.kind === 'created' ? 201 : 200 },
  );
}
