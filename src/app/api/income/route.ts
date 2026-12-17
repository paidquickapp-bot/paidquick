// @polsia:user-owned — Pro income dashboard data boundary.
import 'server-only';

import { NextResponse } from 'next/server';
import { invoiceIssuedAt } from '@/lib/business/free-account';
import { aggregateIncome } from '@/lib/business/income';
import { projectLateFee } from '@/lib/business/invoice-late-fees';
import { summarizePayments } from '@/lib/business/invoice-payments';
import { projectInvoiceStatus } from '@/lib/business/invoice-status';
import { requireProAccess } from '@/lib/business/pro-access';
import { incomeResponseSchema } from '@/lib/contracts/income';
import { prisma } from '@/lib/db';
import { documentSpecSchema } from '@/lib/pdf/schema';

export const dynamic = 'force-dynamic';

function metaValue(document: { meta?: Array<{ label: string; value: string }> }, label: string) {
  return document.meta?.find((row) => row.label === label)?.value ?? null;
}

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
      select: {
        id: true,
        invoiceNumber: true,
        clientName: true,
        documentSpec: true,
        sentAt: true,
        createdAt: true,
        sourceDraft: true,
        firstViewedAt: true,
        lateFeeEnabled: true,
        lateFeeDays: true,
      },
    });
    const sourceInvoices = invoices.flatMap((invoice) => {
      const document = documentSpecSchema.safeParse(invoice.documentSpec);
      const issueDate = document.success ? metaValue(document.data, 'Issue date') : null;
      const dueDate = document.success ? metaValue(document.data, 'Due date') : null;
      const totalCents = document.success ? document.data.totalCents : undefined;
      return issueDate && dueDate && typeof totalCents === 'number'
        ? [{ ...invoice, issueDate, dueDate, totalCents }]
        : [];
    });
    const invoiceIds = sourceInvoices.map((invoice) => invoice.id);
    const [onlinePayments, offlinePayments, reports, settings, expenses] = await Promise.all([
      prisma.invoicePayment.findMany({
        where: {
          userId: user.id,
          invoiceId: { in: invoiceIds },
          status: 'succeeded',
          succeededAt: { not: null },
        },
        select: { invoiceId: true, amountCents: true, succeededAt: true },
      }),
      prisma.invoiceOfflinePayment.findMany({
        where: { userId: user.id, invoiceId: { in: invoiceIds } },
        select: { invoiceId: true, amountCents: true, paidAt: true },
      }),
      prisma.invoicePaymentReport.findMany({
        where: {
          userId: user.id,
          invoiceId: { in: invoiceIds },
        },
        select: { invoiceId: true, reportedAmountCents: true, status: true, confirmedAt: true },
        orderBy: [{ reportedAt: 'desc' }, { id: 'desc' }],
      }),
      prisma.incomeTaxSettings.upsert({
        where: { userId: user.id },
        create: { userId: user.id },
        update: {},
        select: { ratePercent: true },
      }),
      prisma.expense.findMany({
        where: { userId: user.id },
        select: { id: true, expenseDate: true, amountCents: true },
      }),
    ]);

    const confirmedReports = reports.filter((report) => report.status === 'confirmed');
    const activeReports = reports.filter((report) => report.status === 'reported');
    const settlements = [
      ...onlinePayments.flatMap((payment) =>
        payment.succeededAt
          ? [
              {
                invoiceId: payment.invoiceId,
                amountCents: payment.amountCents,
                settledAt: payment.succeededAt,
              },
            ]
          : [],
      ),
      ...offlinePayments.map((payment) => ({
        invoiceId: payment.invoiceId,
        amountCents: payment.amountCents,
        settledAt: payment.paidAt,
      })),
      ...confirmedReports.flatMap((report) =>
        report.confirmedAt
          ? [
              {
                invoiceId: report.invoiceId,
                amountCents: report.reportedAmountCents,
                settledAt: report.confirmedAt,
              },
            ]
          : [],
      ),
    ];

    const activeReportByInvoice = new Map<string, number>();
    for (const report of activeReports) {
      if (!activeReportByInvoice.has(report.invoiceId)) {
        activeReportByInvoice.set(report.invoiceId, report.reportedAmountCents);
      }
    }
    const effectiveInvoices = sourceInvoices.map((invoice) => {
      const document = documentSpecSchema.parse(invoice.documentSpec);
      const invoicePayments = settlements
        .filter((settlement) => settlement.invoiceId === invoice.id)
        .map((settlement) => ({
          amountCents: settlement.amountCents,
          status: 'succeeded' as const,
        }));
      const activeReportCents = activeReportByInvoice.get(invoice.id) ?? 0;
      const baseSummary = summarizePayments(invoice.totalCents, invoicePayments, activeReportCents);
      const effective = projectLateFee({
        document,
        sentAt: invoice.sentAt,
        paidCents: baseSummary.paidCents,
        policy: invoice,
      });
      const totalCents = effective.document.totalCents ?? invoice.totalCents;
      const summary = summarizePayments(totalCents, invoicePayments, activeReportCents);
      return {
        ...invoice,
        totalCents,
        status: projectInvoiceStatus({
          sentAt: invoiceIssuedAt(invoice),
          firstViewedAt: invoice.firstViewedAt,
          dueDate: invoice.dueDate,
          summary,
          reportStatus: activeReportCents > 0 ? 'reported' : null,
        }),
      };
    });

    return NextResponse.json(
      incomeResponseSchema.parse(
        aggregateIncome(
          effectiveInvoices,
          settlements,
          settings.ratePercent,
          new Date(),
          expenses.map((expense) => ({
            id: expense.id,
            expenseDate: expense.expenseDate,
            amountCents: expense.amountCents,
          })),
        ),
      ),
    );
  } catch {
    return NextResponse.json({ error: 'Income data is temporarily unavailable.' }, { status: 503 });
  }
}
