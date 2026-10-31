// @polsia:user-owned — server-side client portal token and invoice projection.
import 'server-only';

import { randomBytes } from 'node:crypto';
import { CANONICAL_ORIGIN, canonicalUrl } from '@/lib/business/canonical-url';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import { buildHostedInvoiceQr } from '@/lib/business/hosted-invoice-qr';
import { getInvoiceCurrency } from '@/lib/business/invoice-currency';
import { buildInvoiceReceiptDocument } from '@/lib/business/invoice-receipt';
import { projectInvoiceStatus } from '@/lib/business/invoice-status';
import { prisma } from '@/lib/db';
import { documentSpecSchema } from '@/lib/pdf/schema';

export function normalizeClientEmail(email: string): string {
  return email.trim().toLowerCase();
}

function createPortalToken(): string {
  return randomBytes(32).toString('base64url');
}

function metaValue(
  documentSpec: { meta?: Array<{ label: string; value: string }> },
  label: string,
) {
  return documentSpec.meta?.find((row) => row.label === label)?.value ?? 'Date unavailable';
}

function invoiceFileName(invoiceNumber: string): string {
  return `paidquick-invoice-${invoiceNumber.replace(/[^a-zA-Z0-9-]+/g, '-') || 'invoice'}.pdf`;
}

export async function ensureClientPortal(input: {
  userId: string;
  clientEmail: string;
  clientName: string;
}): Promise<{ token: string; portalUrl: string }> {
  const clientEmail = normalizeClientEmail(input.clientEmail);
  const portal = await prisma.clientPortal.upsert({
    where: { userId_clientEmail: { userId: input.userId, clientEmail } },
    create: {
      token: createPortalToken(),
      userId: input.userId,
      clientEmail,
      clientName: input.clientName.trim() || 'Client',
    },
    update: { clientName: input.clientName.trim() || undefined },
  });
  return { token: portal.token, portalUrl: canonicalUrl(`/portal/${portal.token}`) };
}

async function receiptRows(invoiceId: string, invoiceNumber: string) {
  const [online, offline, reports] = await Promise.all([
    prisma.invoicePayment.findMany({
      where: { invoiceId, status: 'succeeded', succeededAt: { not: null } },
      select: { id: true, amountCents: true, succeededAt: true },
      orderBy: { succeededAt: 'asc' },
    }),
    prisma.invoiceOfflinePayment.findMany({
      where: { invoiceId },
      select: { id: true, amountCents: true, method: true, paidAt: true },
      orderBy: { paidAt: 'asc' },
    }),
    prisma.invoicePaymentReport.findMany({
      where: { invoiceId, status: 'confirmed', confirmedAt: { not: null } },
      select: { id: true, reportedAmountCents: true, method: true, confirmedAt: true },
      orderBy: { confirmedAt: 'asc' },
    }),
  ]);

  return [
    ...online.map((payment) => ({
      id: payment.id,
      paidAt: payment.succeededAt as Date,
      amountCents: payment.amountCents,
      method: 'Online checkout',
    })),
    ...offline.map((payment) => ({
      id: payment.id,
      paidAt: payment.paidAt,
      amountCents: payment.amountCents,
      method: payment.method,
    })),
    ...reports.map((report) => ({
      id: report.id,
      paidAt: report.confirmedAt as Date,
      amountCents: report.reportedAmountCents,
      method: report.method,
    })),
  ].map((payment) => {
    const receipt = buildInvoiceReceiptDocument({ ...payment, invoiceNumber });
    return {
      id: payment.id,
      paidAt: payment.paidAt.toISOString(),
      amountCents: payment.amountCents,
      method: payment.method,
      ...receipt,
    };
  });
}

export async function getClientPortalByToken(token: string) {
  const portal = await prisma.clientPortal.findUnique({ where: { token } });
  if (!portal) return null;
  const owner = await prisma.user.findUnique({
    where: { id: portal.userId },
    select: { id: true },
  });
  if (!owner) return null;

  const invoices = await prisma.hostedInvoice.findMany({
    where: { userId: portal.userId, sentAt: { not: null } },
    orderBy: { createdAt: 'desc' },
  });
  const matching = invoices.filter(
    (invoice) => normalizeClientEmail(invoice.clientEmail) === portal.clientEmail,
  );
  const items = await Promise.all(
    matching.map(async (invoice) => {
      const document = documentSpecSchema.safeParse(invoice.documentSpec);
      if (!document.success) return null;
      const financials = await getHostedInvoiceFinancials(invoice);
      const payments = financials.payments;
      const dueDate = metaValue(document.data, 'Due date');
      const status = projectInvoiceStatus({
        sentAt: invoice.sentAt,
        firstViewedAt: invoice.firstViewedAt,
        dueDate,
        summary: payments.summary,
        reportStatus: payments.report?.status === 'reported' ? 'reported' : null,
      });
      const qr = buildHostedInvoiceQr(CANONICAL_ORIGIN, invoice.token);
      return {
        id: invoice.id,
        token: invoice.token,
        hostedUrl: qr.value,
        qr,
        fileName: invoiceFileName(invoice.invoiceNumber),
        invoiceNumber: invoice.invoiceNumber,
        issueDate: metaValue(document.data, 'Issue date'),
        dueDate,
        totalCents: financials.totalCents,
        lateFeeCents: financials.lateFeeCents,
        paymentRequest: financials.paymentRequest,
        currency: getInvoiceCurrency(invoice.sourceDraft),
        status,
        documentSpec: financials.document,
        payments: { summary: payments.summary, methods: payments.methods },
        receipts: await receiptRows(invoice.id, invoice.invoiceNumber),
        language: invoice.language === 'es' ? ('es' as const) : ('en' as const),
        createdAt: invoice.createdAt,
      };
    }),
  );
  const validItems = items.filter((item): item is NonNullable<typeof item> => item !== null);
  validItems.sort((a, b) => {
    const priority = (status: typeof a.status) =>
      status === 'paid' ? 2 : status === 'overdue' ? 0 : 1;
    return priority(a.status) - priority(b.status) || b.createdAt.getTime() - a.createdAt.getTime();
  });
  return {
    clientName: portal.clientName,
    portalUrl: canonicalUrl(`/portal/${portal.token}`),
    // `matching` is newest first, so the portal follows the client's latest invoice language.
    language: matching[0]?.language === 'es' ? ('es' as const) : ('en' as const),
    invoices: validItems.map(({ createdAt: _createdAt, ...item }) => item),
  };
}
