// @polsia:user-owned — authenticated offline settlement API.
import 'server-only';

import { NextResponse } from 'next/server';
import { invoiceIssuedAt, isFreeOfflinePaymentAllowed } from '@/lib/business/free-account';
import {
  normalizePaymentRequest,
  requestedPaymentAmount,
} from '@/lib/business/hosted-invoice-financials';
import {
  calculateInvoiceSettlement,
  summarizePayments,
  validatePaymentAmount,
} from '@/lib/business/invoice-payments';
import { projectInvoiceStatus } from '@/lib/business/invoice-status';
import { requireAccountAccess } from '@/lib/business/pro-access';
import { recordInvoicePaidEvent } from '@/lib/business/product-events';
import {
  fullOfflinePaymentResponseSchema,
  offlinePaymentRequestSchema,
  offlinePaymentResponseSchema,
  paymentReportStatusSchema,
  paymentStatusSchema,
} from '@/lib/contracts/invoice-payments';
import { prisma } from '@/lib/db';
import { documentSpecSchema } from '@/lib/pdf/schema';

export const dynamic = 'force-dynamic';

function isSerializationConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2034';
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let access: Awaited<ReturnType<typeof requireAccountAccess>>;
  try {
    access = await requireAccountAccess(request);
  } catch (response) {
    return response as Response;
  }
  const { user, pro } = access;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a valid JSON body.' }, { status: 400 });
  }
  const parsed = offlinePaymentRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Choose an offline payment method.' },
      { status: 400 },
    );
  }
  // Free accounts can mark an invoice paid in full; partial payments are Pro.
  if (!pro && !isFreeOfflinePaymentAllowed(parsed.data.mode)) {
    return NextResponse.json(
      { error: 'Partial payments are part of PaidQuick Pro. Use Mark paid for the full amount.' },
      { status: 403 },
    );
  }

  const { id: invoiceId } = await params;
  const invoice = await prisma.hostedInvoice.findFirst({
    where: { id: invoiceId, userId: user.id },
  });
  if (!invoice) {
    return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  }

  const document = documentSpecSchema.safeParse(invoice.documentSpec);
  if (!document.success) {
    return NextResponse.json({ error: 'This hosted invoice is no longer valid.' }, { status: 500 });
  }
  try {
    let transactionResult:
      | {
          conflict: true;
          error: string;
        }
      | {
          conflict: false;
          alreadyPaid: true;
          summary: ReturnType<typeof summarizePayments>;
        }
      | {
          conflict: false;
          alreadyPaid: false;
          payment: {
            id: string;
            amountCents: number;
            method: string;
            note: string | null;
            paidAt: Date;
          };
          summary: ReturnType<typeof summarizePayments>;
        }
      | undefined;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        transactionResult = await prisma.$transaction(
          async (transaction) => {
            const [onlinePayments, offlinePayments, reports] = await Promise.all([
              transaction.invoicePayment.findMany({
                where: { invoiceId: invoice.id },
                select: { amountCents: true, status: true },
              }),
              transaction.invoiceOfflinePayment.findMany({
                where: { invoiceId: invoice.id },
                select: { amountCents: true },
              }),
              transaction.invoicePaymentReport.findMany({
                where: { invoiceId: invoice.id },
                select: { reportedAmountCents: true, status: true },
              }),
            ]);
            const settlement = calculateInvoiceSettlement({
              document: document.data,
              sentAt: invoice.sentAt,
              policy: invoice,
              onlinePayments: onlinePayments.map((payment) => ({
                amountCents: payment.amountCents,
                status: paymentStatusSchema.parse(payment.status),
              })),
              offlinePayments,
              reports: reports.map((report) => ({
                reportedAmountCents: report.reportedAmountCents,
                status: paymentReportStatusSchema.parse(report.status),
              })),
            });
            const isFullSettlement = parsed.data.mode === 'full';
            if (isFullSettlement && settlement.summary.remainingCents === 0) {
              return {
                conflict: false as const,
                alreadyPaid: true as const,
                summary: settlement.summary,
              };
            }
            const request = normalizePaymentRequest(
              invoice.paymentRequestKind,
              invoice.paymentRequestCents,
              settlement.summary.totalCents,
            );
            const amountCents = isFullSettlement
              ? settlement.summary.remainingCents
              : (parsed.data.amountCents ??
                requestedPaymentAmount(request, settlement.availableCents));
            const paymentError = isFullSettlement
              ? null
              : validatePaymentAmount(
                  amountCents,
                  settlement.summary.totalCents,
                  settlement.summary.paidCents,
                  settlement.summary.pendingCents,
                  1,
                );
            if (paymentError) return { conflict: true as const, error: paymentError };

            const paidAt = new Date();
            const payment = await transaction.invoiceOfflinePayment.create({
              data: {
                invoiceId: invoice.id,
                userId: user.id,
                amountCents,
                method: parsed.data.method,
                note: parsed.data.note?.trim() || null,
                paidAt,
              },
            });
            const summary = summarizePayments(
              settlement.summary.totalCents,
              [...settlement.ledger, { amountCents, status: 'succeeded' as const }],
              settlement.summary.reportedCents,
            );
            return { conflict: false as const, alreadyPaid: false as const, payment, summary };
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
        { error: 'Unable to record this payment right now.' },
        { status: 503 },
      );
    }

    if (transactionResult.conflict) {
      return NextResponse.json({ error: transactionResult.error }, { status: 409 });
    }

    const status = projectInvoiceStatus({
      sentAt: invoiceIssuedAt(invoice),
      firstViewedAt: invoice.firstViewedAt,
      dueDate: document.data.meta?.find((row) => row.label === 'Due date')?.value ?? '',
      summary: transactionResult.summary,
      reportStatus: transactionResult.summary.reportedCents > 0 ? 'reported' : null,
    });
    if (transactionResult.alreadyPaid) {
      return NextResponse.json(
        fullOfflinePaymentResponseSchema.parse({
          result: 'already-paid',
          id: null,
          amountCents: 0,
          method: null,
          note: null,
          paidAt: null,
          summary: transactionResult.summary,
          status,
        }),
      );
    }

    await recordInvoicePaidEvent(user.id, transactionResult.payment.id, invoice.id);

    const response = {
      id: transactionResult.payment.id,
      amountCents: transactionResult.payment.amountCents,
      method: transactionResult.payment.method,
      note: transactionResult.payment.note,
      paidAt: transactionResult.payment.paidAt.toISOString(),
      summary: transactionResult.summary,
      status,
    };
    return NextResponse.json(
      parsed.data.mode === 'full'
        ? fullOfflinePaymentResponseSchema.parse({ ...response, result: 'recorded' })
        : offlinePaymentResponseSchema.parse(response),
      { status: 201 },
    );
  } catch (error) {
    if (isSerializationConflict(error)) {
      return NextResponse.json(
        { error: 'Unable to record this payment right now.' },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: 'Unable to record this payment.' }, { status: 500 });
  }
}
