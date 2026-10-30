// @polsia:user-owned — authenticated invoice-owner payment-report rejection API.
import 'server-only';

import { NextResponse } from 'next/server';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import { projectInvoiceStatus } from '@/lib/business/invoice-status';
import { requireProAccess } from '@/lib/business/pro-access';
import { paymentReportConfirmResponseSchema } from '@/lib/contracts/invoice-payments';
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

  let result: 'rejected' | 'already-rejected' | 'already-confirmed' | 'not-found' | undefined;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      result = await prisma.$transaction(
        async (transaction) => {
          const report = await transaction.invoicePaymentReport.findFirst({
            where: { id: reportId, invoiceId, userId: user.id },
          });
          if (!report) return 'not-found';
          if (report.status === 'rejected') return 'already-rejected';
          if (report.status === 'confirmed') return 'already-confirmed';

          await transaction.invoicePaymentReport.update({
            where: { id: report.id },
            data: { status: 'rejected' },
          });
          return 'rejected';
        },
        { isolationLevel: 'Serializable' },
      );
      break;
    } catch (error) {
      if (!isSerializationConflict(error) || attempt === 2) {
        return NextResponse.json(
          { error: 'Unable to reject this payment report right now.' },
          { status: 503 },
        );
      }
    }
  }

  if (!result) {
    return NextResponse.json(
      { error: 'Unable to reject this payment report right now.' },
      { status: 503 },
    );
  }

  if (result === 'not-found') {
    return NextResponse.json({ error: 'Payment report not found.' }, { status: 404 });
  }
  if (result === 'already-confirmed') {
    return NextResponse.json(
      { error: 'A confirmed payment report cannot be rejected.' },
      { status: 409 },
    );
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
