// @polsia:user-owned

import 'server-only';

import { getInvoiceCurrency } from '@/lib/business/invoice-currency';
import { prisma } from '@/lib/db';
import { defineCsvSource } from '@/modules/csv-export/server';
import { amount, type EmptyFilters, iso, parseFilters, paymentStatus } from './common.server';

type PaymentRow = {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  clientName: string;
  source: 'online' | 'offline' | 'reported';
  method: string | null;
  status: string;
  mode: string | null;
  currency: string;
  amountCents: number;
  eventAt: Date;
  reportedAt: Date | null;
  confirmedAt: Date | null;
  note: string | null;
  version: Date;
};

export const paymentSource = defineCsvSource<PaymentRow, EmptyFilters>({
  id: 'payments',
  label: 'Payments',
  schemaVersion: '1',
  columns: [
    {
      key: 'payment_id',
      label: 'Payment ID',
      kind: 'identifier',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.id,
    },
    {
      key: 'invoice_id',
      label: 'Invoice ID',
      kind: 'identifier',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.invoiceId,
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
      key: 'record_source',
      label: 'Record source',
      kind: 'text',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.source,
    },
    {
      key: 'method',
      label: 'Method',
      kind: 'text',
      access: 'readonly',
      nullable: true,
      serialize: (row) => row.method,
    },
    {
      key: 'status',
      label: 'Status',
      kind: 'text',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.status,
    },
    {
      key: 'mode',
      label: 'Mode',
      kind: 'text',
      access: 'readonly',
      nullable: true,
      serialize: (row) => row.mode,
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
      key: 'amount',
      label: 'Amount',
      kind: 'number',
      access: 'readonly',
      nullable: false,
      serialize: (row) => amount(row.amountCents),
    },
    {
      key: 'event_date',
      label: 'Event date',
      kind: 'datetime',
      access: 'readonly',
      nullable: false,
      serialize: (row) => row.eventAt.toISOString(),
    },
    {
      key: 'reported_at',
      label: 'Reported at',
      kind: 'datetime',
      access: 'readonly',
      nullable: true,
      serialize: (row) => iso(row.reportedAt),
    },
    {
      key: 'confirmed_at',
      label: 'Confirmed at',
      kind: 'datetime',
      access: 'readonly',
      nullable: true,
      serialize: (row) => iso(row.confirmedAt),
    },
    {
      key: 'note',
      label: 'Note',
      kind: 'text',
      access: 'readonly',
      nullable: true,
      serialize: (row) => row.note,
    },
  ],
  parseFilters,
  authorizeColumns: async () => [
    'payment_id',
    'invoice_id',
    'invoice_number',
    'client_name',
    'record_source',
    'method',
    'status',
    'mode',
    'currency',
    'amount',
    'event_date',
    'reported_at',
    'confirmed_at',
    'note',
  ],
  keyOf: (row) => `${row.source}_${row.id}`,
  versionOf: (row) => row.version.toISOString(),
  readRows: async ({ context, limit }) =>
    prisma.$transaction(async (transaction) => {
      await transaction.$executeRawUnsafe('SET LOCAL statement_timeout = 30000');
      const invoices = await transaction.hostedInvoice.findMany({
        where: { userId: context.scopeId },
        select: { id: true, invoiceNumber: true, clientName: true, sourceDraft: true },
      });
      if (invoices.length === 0) return [];
      const invoiceMap = new Map(
        invoices.map((invoice) => [
          invoice.id,
          {
            invoiceNumber: invoice.invoiceNumber,
            clientName: invoice.clientName,
            currency: getInvoiceCurrency(invoice.sourceDraft),
          },
        ]),
      );
      const invoiceIds = [...invoiceMap.keys()];
      const [onlinePayments, offlinePayments, reports] = await Promise.all([
        transaction.invoicePayment.findMany({
          where: { userId: context.scopeId, invoiceId: { in: invoiceIds } },
          select: {
            id: true,
            invoiceId: true,
            amountCents: true,
            status: true,
            mode: true,
            createdAt: true,
            updatedAt: true,
            succeededAt: true,
          },
        }),
        transaction.invoiceOfflinePayment.findMany({
          where: { userId: context.scopeId, invoiceId: { in: invoiceIds } },
          select: {
            id: true,
            invoiceId: true,
            amountCents: true,
            method: true,
            note: true,
            paidAt: true,
            createdAt: true,
          },
        }),
        transaction.invoicePaymentReport.findMany({
          where: { userId: context.scopeId, invoiceId: { in: invoiceIds } },
          select: {
            id: true,
            invoiceId: true,
            reportedAmountCents: true,
            method: true,
            note: true,
            status: true,
            reportedAt: true,
            confirmedAt: true,
            updatedAt: true,
          },
        }),
      ]);
      const rows: PaymentRow[] = [];
      for (const payment of onlinePayments) {
        const invoice = invoiceMap.get(payment.invoiceId);
        if (!invoice) continue;
        rows.push({
          id: payment.id,
          invoiceId: payment.invoiceId,
          ...invoice,
          source: 'online',
          method: null,
          status: paymentStatus(payment.status),
          mode: payment.mode,
          amountCents: payment.amountCents,
          eventAt: payment.succeededAt ?? payment.createdAt,
          reportedAt: null,
          confirmedAt: null,
          note: null,
          version: payment.updatedAt,
        });
      }
      for (const payment of offlinePayments) {
        const invoice = invoiceMap.get(payment.invoiceId);
        if (!invoice) continue;
        rows.push({
          id: payment.id,
          invoiceId: payment.invoiceId,
          ...invoice,
          source: 'offline',
          method: payment.method,
          status: 'succeeded',
          mode: null,
          amountCents: payment.amountCents,
          eventAt: payment.paidAt,
          reportedAt: null,
          confirmedAt: null,
          note: payment.note,
          version: payment.createdAt,
        });
      }
      for (const report of reports) {
        const invoice = invoiceMap.get(report.invoiceId);
        if (!invoice) continue;
        rows.push({
          id: report.id,
          invoiceId: report.invoiceId,
          ...invoice,
          source: 'reported',
          method: report.method,
          status: report.status,
          mode: null,
          amountCents: report.reportedAmountCents,
          eventAt: report.reportedAt,
          reportedAt: report.reportedAt,
          confirmedAt: report.confirmedAt,
          note: report.note,
          version: report.updatedAt,
        });
      }
      return rows
        .sort(
          (left, right) =>
            right.eventAt.getTime() - left.eventAt.getTime() || left.id.localeCompare(right.id),
        )
        .slice(0, limit);
    }),
});
