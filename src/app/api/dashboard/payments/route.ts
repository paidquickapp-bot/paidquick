// @polsia:user-owned — Pro-scoped payment activity API.
import 'server-only';

import { NextResponse } from 'next/server';
import { getInvoiceCurrency } from '@/lib/business/invoice-currency';
import { requireProAccess } from '@/lib/business/pro-access';
import { dashboardPaymentsResponseSchema } from '@/lib/contracts/invoice-payments';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }

  try {
    const invoices = await prisma.hostedInvoice.findMany({
      where: { userId: user.id },
      select: { id: true, invoiceNumber: true, clientName: true, sourceDraft: true },
    });
    const invoiceMap = new Map(invoices.map((invoice) => [invoice.id, invoice]));
    const [payments, reports] = await Promise.all([
      prisma.invoicePayment.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.invoicePaymentReport.findMany({
        where: { userId: user.id },
        orderBy: { reportedAt: 'desc' },
        take: 100,
      }),
    ]);
    return NextResponse.json(
      dashboardPaymentsResponseSchema.parse({
        items: [
          ...payments.flatMap((payment) => {
            const invoice = invoiceMap.get(payment.invoiceId);
            if (!invoice) return [];
            return [
              {
                id: payment.id,
                invoiceNumber: invoice.invoiceNumber,
                clientName: invoice.clientName,
                amountCents: payment.amountCents,
                currency: getInvoiceCurrency(invoice.sourceDraft),
                status: payment.status,
                mode: payment.mode,
                createdAt: payment.createdAt.toISOString(),
                succeededAt: payment.succeededAt?.toISOString() ?? null,
                reportedAt: null,
              },
            ];
          }),
          ...reports.flatMap((report) => {
            const invoice = invoiceMap.get(report.invoiceId);
            if (!invoice) return [];
            return [
              {
                id: report.id,
                invoiceNumber: invoice.invoiceNumber,
                clientName: invoice.clientName,
                amountCents: report.reportedAmountCents,
                currency: getInvoiceCurrency(invoice.sourceDraft),
                status: report.status,
                mode: 'full' as const,
                createdAt: report.reportedAt.toISOString(),
                succeededAt: report.confirmedAt?.toISOString() ?? null,
                reportedAt: report.reportedAt.toISOString(),
              },
            ];
          }),
        ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      }),
    );
  } catch {
    return NextResponse.json({ error: 'Unable to load payment activity.' }, { status: 500 });
  }
}
