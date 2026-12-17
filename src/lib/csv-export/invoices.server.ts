// @polsia:user-owned

import 'server-only';

import { invoiceIssuedAt } from '@/lib/business/free-account';
import { getInvoiceCurrency } from '@/lib/business/invoice-currency';
import { projectLateFee } from '@/lib/business/invoice-late-fees';
import { summarizePayments } from '@/lib/business/invoice-payments';
import { projectInvoiceStatus } from '@/lib/business/invoice-status';
import { prisma } from '@/lib/db';
import { documentSpecSchema } from '@/lib/pdf/schema';
import { defineCsvSource } from '@/modules/csv-export/server';
import {
  amount,
  dateOnly,
  type EmptyFilters,
  iso,
  parseFilters,
  paymentStatus,
} from './common.server';

type InvoiceRow = {
  id: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  createdAt: Date;
  sentAt: Date | null;
  firstViewedAt: Date | null;
  issueDate: string | null;
  dueDate: string | null;
  currency: string;
  totalCents: number;
  settledCents: number;
  remainingCents: number;
  status: string;
};

export const invoiceSource = defineCsvSource<InvoiceRow, EmptyFilters>({
  id: 'invoices',
  label: 'Invoices',
  schemaVersion: '1',
  columns: [
    {
      key: 'invoice_id',
      label: 'Invoice ID',
      kind: 'identifier',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.id,
    },
    {
      key: 'invoice_number',
      label: 'Invoice number',
      kind: 'text',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.invoiceNumber,
    },
    {
      key: 'client_name',
      label: 'Client name',
      kind: 'text',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.clientName,
    },
    {
      key: 'client_email',
      label: 'Client email',
      kind: 'text',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.clientEmail,
    },
    {
      key: 'issue_date',
      label: 'Issue date',
      kind: 'date',
      access: 'readonly',
      nullable: true,
      serialize: (row) => row.issueDate,
    },
    {
      key: 'due_date',
      label: 'Due date',
      kind: 'date',
      access: 'readonly',
      nullable: true,
      serialize: (row) => row.dueDate,
    },
    {
      key: 'created_at',
      label: 'Created at',
      kind: 'datetime',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.createdAt.toISOString(),
    },
    {
      key: 'sent_at',
      label: 'Sent at',
      kind: 'datetime',
      access: 'readonly',
      nullable: true,
      serialize: (row) => iso(row.sentAt),
    },
    {
      key: 'viewed_at',
      label: 'Viewed at',
      kind: 'datetime',
      access: 'readonly',
      nullable: true,
      serialize: (row) => iso(row.firstViewedAt),
    },
    {
      key: 'currency',
      label: 'Currency',
      kind: 'text',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.currency,
    },
    {
      key: 'total_amount',
      label: 'Total amount',
      kind: 'number',
      access: 'readonly',
      nullable: false,
      serialize: (row) => amount(row.totalCents),
    },
    {
      key: 'settled_amount',
      label: 'Settled amount',
      kind: 'number',
      access: 'readonly',
      nullable: false,
      serialize: (row) => amount(row.settledCents),
    },
    {
      key: 'remaining_amount',
      label: 'Remaining amount',
      kind: 'number',
      access: 'readonly',
      nullable: false,
      serialize: (row) => amount(row.remainingCents),
    },
    {
      key: 'status',
      label: 'Invoice status',
      kind: 'text',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.status,
    },
  ],
  parseFilters,
  authorizeColumns: async () => [
    'invoice_id',
    'invoice_number',
    'client_name',
    'client_email',
    'issue_date',
    'due_date',
    'created_at',
    'sent_at',
    'viewed_at',
    'currency',
    'total_amount',
    'settled_amount',
    'remaining_amount',
    'status',
  ],
  keyOf: (row) => row.id,
  versionOf: (row) => row.createdAt.toISOString(),
  readRows: async ({ context, limit }) =>
    prisma.$transaction(async (transaction) => {
      await transaction.$executeRawUnsafe('SET LOCAL statement_timeout = 30000');
      const invoices = await transaction.hostedInvoice.findMany({
        where: { userId: context.scopeId },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        take: limit,
      });
      if (invoices.length === 0) return [];
      const invoiceIds = invoices.map((invoice) => invoice.id);
      const [onlinePayments, offlinePayments, reports] = await Promise.all([
        transaction.invoicePayment.findMany({
          where: { userId: context.scopeId, invoiceId: { in: invoiceIds } },
          select: { invoiceId: true, amountCents: true, status: true },
        }),
        transaction.invoiceOfflinePayment.findMany({
          where: { userId: context.scopeId, invoiceId: { in: invoiceIds } },
          select: { invoiceId: true, amountCents: true },
        }),
        transaction.invoicePaymentReport.findMany({
          where: { userId: context.scopeId, invoiceId: { in: invoiceIds } },
          select: { invoiceId: true, reportedAmountCents: true, status: true },
        }),
      ]);

      return invoices.flatMap((invoice): InvoiceRow[] => {
        const document = documentSpecSchema.safeParse(invoice.documentSpec);
        if (!document.success) return [];
        const invoiceOnline = onlinePayments
          .filter((payment) => payment.invoiceId === invoice.id)
          .map((payment) => ({
            amountCents: payment.amountCents,
            status: paymentStatus(payment.status),
          }));
        const invoiceOffline = offlinePayments
          .filter((payment) => payment.invoiceId === invoice.id)
          .map((payment) => ({ amountCents: payment.amountCents, status: 'succeeded' as const }));
        const confirmedReports = reports
          .filter((report) => report.invoiceId === invoice.id && report.status === 'confirmed')
          .map((report) => ({
            amountCents: report.reportedAmountCents,
            status: 'succeeded' as const,
          }));
        const activeReport = reports.find(
          (report) => report.invoiceId === invoice.id && report.status === 'reported',
        );
        const baseSummary = summarizePayments(
          document.data.totalCents ?? 0,
          [...invoiceOnline, ...invoiceOffline, ...confirmedReports],
          activeReport?.reportedAmountCents ?? 0,
        );
        const effective = projectLateFee({
          document: document.data,
          sentAt: invoice.sentAt,
          paidCents: baseSummary.paidCents,
          policy: invoice,
        });
        const summary = summarizePayments(
          effective.document.totalCents ?? 0,
          [...invoiceOnline, ...invoiceOffline, ...confirmedReports],
          activeReport?.reportedAmountCents ?? 0,
        );
        const issueDate = dateOnly(document.data.meta, 'Issue date');
        const dueDate = dateOnly(document.data.meta, 'Due date');
        return [
          {
            id: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            clientName: invoice.clientName,
            clientEmail: invoice.clientEmail,
            createdAt: invoice.createdAt,
            sentAt: invoice.sentAt,
            firstViewedAt: invoice.firstViewedAt,
            issueDate,
            dueDate,
            currency: getInvoiceCurrency(invoice.sourceDraft),
            totalCents: effective.document.totalCents ?? 0,
            settledCents: summary.paidCents,
            remainingCents: summary.remainingCents,
            status: projectInvoiceStatus({
              sentAt: invoiceIssuedAt(invoice),
              firstViewedAt: invoice.firstViewedAt,
              dueDate: dueDate ?? '',
              summary,
              reportStatus: activeReport ? 'reported' : null,
            }),
          },
        ];
      });
    }),
});
