// @polsia:user-owned — server-side invoice payment aggregation.
import 'server-only';

import type { CurrencyCode } from '@/lib/business/invoice';
import { summarizePayments } from '@/lib/business/invoice-payments';
import { buildPaymentMethodOptions } from '@/lib/business/payment-links';
import type { PaymentRequest } from '@/lib/contracts/hosted-invoice';
import { paymentStatusSchema } from '@/lib/contracts/invoice-payments';
import { prisma } from '@/lib/db';

function requestedAmount(paymentRequest: PaymentRequest | null, remainingCents: number): number {
  return paymentRequest ? Math.min(paymentRequest.amountCents, remainingCents) : remainingCents;
}

export async function getInvoicePaymentData(
  invoiceId: string,
  totalCents: number,
  paymentRequest: PaymentRequest | null = null,
  currency: CurrencyCode,
  invoiceNumber?: string,
) {
  const [payments, offlinePayments, instructions, reports] = await Promise.all([
    prisma.invoicePayment.findMany({
      where: { invoiceId },
      select: { amountCents: true, status: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.invoiceOfflinePayment.findMany({
      where: { invoiceId },
      select: { amountCents: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.invoicePaymentInstructions.findUnique({ where: { invoiceId } }),
    prisma.invoicePaymentReport.findMany({
      where: { invoiceId },
      orderBy: [{ reportedAt: 'desc' }, { id: 'desc' }],
    }),
  ]);

  const confirmedReports = reports.filter((report) => report.status === 'confirmed');
  const activeReport = reports.find((report) => report.status === 'reported');
  const settledPayments = [
    ...payments.map((payment) => ({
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
  const saved = {
    stripePaymentLink: instructions?.stripePaymentLink ?? null,
    zelle: instructions?.zelle ?? null,
    venmo: instructions?.venmo ?? null,
    paypal: instructions?.paypal ?? null,
    cashApp: instructions?.cashApp ?? null,
    squarePaymentLink: instructions?.squarePaymentLink ?? null,
    bankTransfer: instructions?.bankTransfer ?? null,
    check: instructions?.check ?? null,
  };
  const summary = summarizePayments(
    totalCents,
    settledPayments,
    activeReport?.reportedAmountCents ?? 0,
  );
  const selectedReport = activeReport ?? reports[0] ?? null;

  return {
    summary,
    instructions: saved,
    methods: buildPaymentMethodOptions(
      saved,
      requestedAmount(
        paymentRequest,
        Math.max(totalCents - summary.paidCents - summary.pendingCents, 0),
      ),
      currency,
      invoiceNumber,
    ),
    report: selectedReport
      ? {
          id: selectedReport.id,
          invoiceId,
          reportedAmountCents: selectedReport.reportedAmountCents,
          method: selectedReport.method,
          note: selectedReport.note,
          status: selectedReport.status,
          reportedAt: selectedReport.reportedAt.toISOString(),
          confirmedAt: selectedReport.confirmedAt?.toISOString() ?? null,
        }
      : null,
  };
}
