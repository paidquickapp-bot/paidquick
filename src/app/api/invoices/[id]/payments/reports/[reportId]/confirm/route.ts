// @polsia:user-owned — authenticated freelancer payment-report confirmation API.
import 'server-only';

import { NextResponse } from 'next/server';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import { calculateInvoiceSettlement, validatePaymentAmount } from '@/lib/business/invoice-payments';
import { projectInvoiceStatus } from '@/lib/business/invoice-status';
import { requireProAccess } from '@/lib/business/pro-access';
import { recordInvoicePaidEvent } from '@/lib/business/product-events';
import {
  paymentReportConfirmResponseSchema,
  paymentReportStatusSchema,
  paymentStatusSchema,
} from '@/lib/contracts/invoice-payments';
import { prisma } from '@/lib/db';
import { documentSpecSchema } from '@/lib/pdf/schema';

export const dynamic = 'force-dynamic';

function isSerializationConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2034';
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; reportId: string }> },
) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const { id: invoiceId, reportId } = await params;
  const invoice = await prisma.hostedInvoice.findFirst({
    where: { id: invoiceId, userId: user.id },
  });
  if (!invoice) return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  const document = documentSpecSchema.safeParse(invoice.documentSpec);
  if (!document.success) {
    return NextResponse.json({ error: 'This hosted invoice is unavailable.' }, { status: 404 });
  }

  let transactionResult:
    | { kind: 'confirmed' | 'already-confirmed' }
    | { kind: 'already-rejected' }
    | { kind: 'not-found' | 'conflict'; message: string }
    | undefined;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      transactionResult = await prisma.$transaction(
        async (transaction) => {
          const report = await transaction.invoicePaymentReport.findFirst({
            where: { id: reportId, invoiceId, userId: user.id },
          });
          if (!report) return { kind: 'not-found' as const, message: 'Payment report not found.' };
          if (report.status === 'confirmed') return { kind: 'already-confirmed' as const };
          if (report.status === 'rejected') return { kind: 'already-rejected' as const };

          const [online, offline, reports] = await Promise.all([
            transaction.invoicePayment.findMany({
              where: { invoiceId },
              select: { amountCents: true, status: true },
            }),
            transaction.invoiceOfflinePayment.findMany({
              where: { invoiceId },
              select: { amountCents: true },
            }),
            transaction.invoicePaymentReport.findMany({
              where: { invoiceId },
              select: { reportedAmountCents: true, status: true },
            }),
          ]);
          const settlement = calculateInvoiceSettlement({
            document: document.data,
            sentAt: invoice.sentAt,
            policy: invoice,
            onlinePayments: online.map((item) => ({
              amountCents: item.amountCents,
              status: paymentStatusSchema.parse(item.status),
            })),
            offlinePayments: offline,
            reports: reports.map((item) => ({
              reportedAmountCents: item.reportedAmountCents,
              status: paymentReportStatusSchema.parse(item.status),
            })),
          });
          const paymentError = validatePaymentAmount(
            report.reportedAmountCents,
            settlement.summary.totalCents,
            settlement.summary.paidCents,
            settlement.summary.pendingCents,
          );
          if (paymentError) return { kind: 'conflict' as const, message: paymentError };

          await transaction.invoicePaymentReport.update({
            where: { id: report.id },
            data: { status: 'confirmed', confirmedAt: new Date() },
          });
          return { kind: 'confirmed' as const };
        },
        { isolationLevel: 'Serializable' },
      );
      break;
    } catch (error) {
      if (!isSerializationConflict(error) || attempt === 2) throw error;
    }
  }

  if (!transactionResult) {
    return NextResponse.json(
      { error: 'Unable to confirm this payment right now.' },
      { status: 503 },
    );
  }
  if (transactionResult.kind === 'not-found') {
    return NextResponse.json({ error: transactionResult.message }, { status: 404 });
  }
  if (transactionResult.kind === 'conflict') {
    return NextResponse.json({ error: transactionResult.message }, { status: 409 });
  }
  if (transactionResult.kind === 'already-rejected') {
    return NextResponse.json(
      { error: 'A rejected payment report cannot be confirmed.' },
      { status: 409 },
    );
  }

  if (transactionResult.kind === 'confirmed') {
    await recordInvoicePaidEvent(user.id, `${invoiceId}:${reportId}`, invoice.id);
  }

  const current = (await getHostedInvoiceFinancials(invoice)).payments;
  const dueDate = document.data.meta?.find((row) => row.label === 'Due date')?.value ?? '';
  return NextResponse.json(
    paymentReportConfirmResponseSchema.parse({
      report: current.report,
      summary: current.summary,
      status: projectInvoiceStatus({
        sentAt: invoice.sentAt,
        firstViewedAt: invoice.firstViewedAt,
        dueDate,
        summary: current.summary,
        reportStatus: current.report?.status === 'reported' ? 'reported' : null,
      }),
    }),
  );
}
