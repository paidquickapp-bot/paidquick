// @polsia:user-owned — server-side effective hosted-invoice financial projection.
import 'server-only';

import { storedInvoiceBusinessName } from '@/lib/business/invoice';
import { getInvoiceCurrency } from '@/lib/business/invoice-currency';
import { invoicePaymentTermsLabel, paymentTermsDaysBetween } from '@/lib/business/invoice-defaults';
import { projectLateFee } from '@/lib/business/invoice-late-fees';
import { getInvoicePaymentData } from '@/lib/business/invoice-payment-data';
import { buildInvoicePaymentDocument } from '@/lib/business/invoice-payment-document';
import type { PaymentRequest } from '@/lib/contracts/hosted-invoice';
import { brandedDocumentSpecSchema } from '@/lib/contracts/hosted-invoice';
import { invoiceLogoDataUrlSchema } from '@/lib/contracts/invoice-branding';
import { prisma } from '@/lib/db';
import { withLayoutFinancials } from '@/lib/pdf/invoice-layout';

export function normalizePaymentRequest(
  kind: string | null | undefined,
  amountCents: number | null | undefined,
  totalCents: number,
): PaymentRequest | null {
  if ((kind !== 'deposit' && kind !== 'partial') || !Number.isInteger(amountCents)) return null;
  if ((amountCents ?? 0) < 100 || (amountCents ?? 0) > totalCents) return null;
  return { kind, amountCents: amountCents as number };
}

export function requestedPaymentAmount(
  request: PaymentRequest | null | undefined,
  remainingCents: number,
): number {
  return request ? Math.min(request.amountCents, remainingCents) : remainingCents;
}

type HostedInvoiceFinancialInput = {
  id: string;
  /** Owner of the invoice; used to show the logo saved in Settings on older invoices. */
  userId?: string | null;
  senderName?: string | null;
  invoiceNumber: string;
  documentSpec: unknown;
  sourceDraft: unknown;
  sentAt: Date | null;
  lateFeeEnabled?: boolean | null;
  lateFeeDays?: number | null;
  paymentRequestCents?: number | null;
  paymentRequestKind?: string | null;
};

function metaValue(document: { meta?: Array<{ label: string; value: string }> }, label: string) {
  return document.meta?.find((row) => row.label === label)?.value ?? '';
}

function canonicalizeInvoiceDocument(
  document: ReturnType<typeof brandedDocumentSpecSchema.parse>,
  invoice: HostedInvoiceFinancialInput,
) {
  const issueDate = metaValue(document, 'Issue date');
  const dueDate = metaValue(document, 'Due date') || metaValue(document, 'Due');
  const paymentTerms =
    metaValue(document, 'Payment terms') ||
    invoicePaymentTermsLabel(paymentTermsDaysBetween(issueDate, dueDate) ?? 14);
  const senderName = storedInvoiceBusinessName({
    storedSenderName: invoice.senderName ?? '',
    sourceDraft: invoice.sourceDraft,
    documentSpec: document,
  });
  const meta = (document.meta ?? []).map((row) => {
    if (row.label !== 'From') return row;
    const [, ...details] = row.value.split(' | ');
    return { ...row, value: [senderName, ...details].join(' | ') };
  });
  if (!meta.some((row) => row.label === 'Payment terms')) {
    meta.push({ label: 'Payment terms', value: paymentTerms });
  }
  return { ...document, meta };
}

type BrandedInvoiceDocument = ReturnType<typeof brandedDocumentSpecSchema.parse>;

/**
 * Invoices keep the logo they were created with. When an invoice has none (it was made
 * before the owner saved a logo in Settings, or from an estimate), show the logo the
 * owner saves in Settings now, on both the invoice link and its PDF. Best-effort: a
 * lookup problem never blocks the invoice.
 */
async function withOwnerSettingsLogo(
  document: BrandedInvoiceDocument,
  userId: string | null | undefined,
): Promise<BrandedInvoiceDocument> {
  if (!userId || document.logoDataUrl || document.layout?.logoDataUrl) return document;
  try {
    const branding = await prisma.invoiceBrandingSettings.findUnique({
      where: { userId },
      select: { logoDataUrl: true },
    });
    const logo = invoiceLogoDataUrlSchema.safeParse(branding?.logoDataUrl);
    if (!logo.success) return document;
    return {
      ...document,
      logoDataUrl: logo.data,
      ...(document.layout ? { layout: { ...document.layout, logoDataUrl: logo.data } } : {}),
    };
  } catch {
    return document;
  }
}

export async function getHostedInvoiceFinancials(
  invoice: HostedInvoiceFinancialInput,
  now = new Date(),
) {
  const baseDocument = await withOwnerSettingsLogo(
    canonicalizeInvoiceDocument(brandedDocumentSpecSchema.parse(invoice.documentSpec), invoice),
    invoice.userId,
  );
  const baseRequest = normalizePaymentRequest(
    invoice.paymentRequestKind,
    invoice.paymentRequestCents,
    baseDocument.totalCents ?? 0,
  );
  const currency = getInvoiceCurrency(invoice.sourceDraft);
  const basePayments = await getInvoicePaymentData(
    invoice.id,
    baseDocument.totalCents ?? 0,
    baseRequest,
    currency,
    invoice.invoiceNumber,
  );
  const lateFee = projectLateFee({
    document: baseDocument,
    sentAt: invoice.sentAt,
    paidCents: basePayments.summary.paidCents,
    policy: invoice,
    now,
  });
  const payments = lateFee.applied
    ? await getInvoicePaymentData(
        invoice.id,
        lateFee.document.totalCents ?? 0,
        baseRequest,
        currency,
        invoice.invoiceNumber,
      )
    : basePayments;
  const lateFeeLine = lateFee.applied
    ? lateFee.document.lineItems?.find((item) => item.description.startsWith('Late fee ('))
    : undefined;
  const document = withLayoutFinancials(
    buildInvoicePaymentDocument(lateFee.document, payments.methods, invoice.invoiceNumber),
    {
      totalCents: lateFee.document.totalCents ?? 0,
      lateFee: lateFeeLine
        ? { label: lateFeeLine.description, amountCents: lateFeeLine.unitAmountCents }
        : null,
      amountPaidCents: payments.summary.paidCents,
      balanceDueCents: payments.summary.remainingCents,
      paymentMethods: payments.methods.map((method) => ({
        label: method.label,
        value: method.value,
        // Provider prefill notes are UI guidance; the PDF shows the pay link when there is one.
        ...(method.actionUrl ? { detail: method.actionUrl } : {}),
      })),
    },
  );
  return {
    baseDocument,
    document,
    lateFeeCents: lateFee.lateFeeCents,
    overdueDays: lateFee.overdueDays,
    payments,
    totalCents: lateFee.document.totalCents ?? 0,
    paymentRequest: normalizePaymentRequest(
      invoice.paymentRequestKind,
      invoice.paymentRequestCents,
      lateFee.document.totalCents ?? 0,
    ),
    paymentAmountCents: requestedPaymentAmount(
      normalizePaymentRequest(
        invoice.paymentRequestKind,
        invoice.paymentRequestCents,
        lateFee.document.totalCents ?? 0,
      ),
      payments.summary.remainingCents,
    ),
    currency,
  };
}
