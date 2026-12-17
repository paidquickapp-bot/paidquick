// @polsia:user-owned — public hosted-invoice read and Pro email delivery API.
import 'server-only';

import { NextResponse } from 'next/server';
import { CANONICAL_ORIGIN } from '@/lib/business/canonical-url';
import {
  formatCustomerDocumentDate,
  localizeDocumentSpec,
  localizedInvoicePaymentTerms,
  localizedPaymentInstructionText,
  localizedPaymentMethodLabel,
} from '@/lib/business/document-language';
import { isFreePlanInvoice } from '@/lib/business/free-account';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import { buildHostedInvoiceQr } from '@/lib/business/hosted-invoice-qr';
import { effectiveInvoiceBusinessName, storedInvoiceBusinessName } from '@/lib/business/invoice';
import {
  applyInvoiceAttribution,
  TRIAL_PAIDQUICK_ATTRIBUTION,
} from '@/lib/business/invoice-attribution';
import { getInvoiceCurrency } from '@/lib/business/invoice-currency';
import { invoicePaymentTermsLabel, paymentTermsDaysBetween } from '@/lib/business/invoice-defaults';
import { projectInvoiceStatus } from '@/lib/business/invoice-status';
import { listJobAttachments } from '@/lib/business/job-attachments';
import { ownerHasProAccess } from '@/lib/business/pro-access';
import { getTrialAccountState } from '@/lib/business/pro-trial-usage';
import {
  brandedDocumentSpecSchema,
  hostedInvoicePublicResponseSchema,
} from '@/lib/contracts/hosted-invoice';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

function metaValue(
  documentSpec: { meta?: Array<{ label: string; value: string }> },
  label: string,
  fallback = '',
) {
  return documentSpec.meta?.find((row) => row.label === label)?.value ?? fallback;
}

function fileName(invoiceNumber: string) {
  return `paidquick-invoice-${invoiceNumber.replace(/[^a-zA-Z0-9-]+/g, '-')}.pdf`;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: token } = await params;
  const invoice = await prisma.hostedInvoice.findUnique({ where: { token } });
  if (!invoice || !invoice.sentAt) {
    return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  }

  const document = brandedDocumentSpecSchema.safeParse(invoice.documentSpec);
  if (!document.success) {
    return NextResponse.json(
      { error: 'This hosted invoice is no longer available.' },
      { status: 404 },
    );
  }

  if (invoice.sentAt && !invoice.firstViewedAt) {
    await prisma.hostedInvoice.updateMany({
      where: { id: invoice.id, firstViewedAt: null },
      data: { firstViewedAt: new Date() },
    });
  }
  const viewedInvoice = await prisma.hostedInvoice.findUnique({ where: { id: invoice.id } });
  const currentInvoice = viewedInvoice ?? invoice;

  const [financials, estimateDepositPaidCents, trialState, attachments, ownerPro] =
    await Promise.all([
      getHostedInvoiceFinancials(currentInvoice),
      getConfirmedEstimateDepositPaidCents(currentInvoice),
      getTrialAccountState(currentInvoice.userId),
      listJobAttachments({ type: 'invoice', id: currentInvoice.id }),
      isFreePlanInvoice(currentInvoice.sourceDraft)
        ? ownerHasProAccess(currentInvoice.userId)
        : Promise.resolve(true),
    ]);
  // Saved by a free account (option 1) and the owner still has no Pro: a plain read-only page.
  // Payment details stay in the notes as text. Invoices made with Pro keep today's behavior.
  const plain = !ownerPro;
  const trialAttribution = Boolean(
    trialState.trial &&
      !trialState.converted &&
      currentInvoice.sentAt &&
      currentInvoice.sentAt >= trialState.trial.startedAt,
  );
  const documentSpec = trialAttribution
    ? applyInvoiceAttribution(financials.document, false, TRIAL_PAIDQUICK_ATTRIBUTION)
    : financials.document;
  const language = currentInvoice.language === 'es' ? 'es' : 'en';
  const payments = financials.payments;
  const dueDate = metaValue(document.data, 'Due date', 'the listed due date');
  const issueDate = metaValue(document.data, 'Issue date');
  const paymentTermsLabel =
    metaValue(document.data, 'Payment terms') ||
    invoicePaymentTermsLabel(paymentTermsDaysBetween(issueDate, dueDate) ?? 14);
  const qr = buildHostedInvoiceQr(CANONICAL_ORIGIN, currentInvoice.token);
  const localizedQr =
    language === 'es'
      ? {
          ...qr,
          label:
            'Escanee para abrir esta factura y elegir una opción de pago. PaidQuick no procesa ni retiene pagos.',
        }
      : qr;

  return NextResponse.json(
    hostedInvoicePublicResponseSchema.parse({
      id: currentInvoice.id,
      language,
      hostedUrl: qr.value,
      qr: localizedQr,
      fileName: fileName(currentInvoice.invoiceNumber),
      senderName: effectiveInvoiceBusinessName(
        storedInvoiceBusinessName({
          storedSenderName: currentInvoice.senderName,
          sourceDraft: currentInvoice.sourceDraft,
          documentSpec: document.data,
        }),
        currentInvoice.senderName,
      ),
      clientName: currentInvoice.clientName,
      invoiceNumber: currentInvoice.invoiceNumber,
      issueDate: formatCustomerDocumentDate(issueDate, language),
      dueDate: formatCustomerDocumentDate(dueDate, language),
      paymentTermsLabel: localizedInvoicePaymentTerms(paymentTermsLabel, language),
      totalCents: financials.totalCents,
      estimateDepositPaidCents,
      lateFeeCents: financials.lateFeeCents,
      paymentRequest: financials.paymentRequest,
      currency: getInvoiceCurrency(currentInvoice.sourceDraft),
      status: projectInvoiceStatus({
        sentAt: currentInvoice.sentAt,
        firstViewedAt: currentInvoice.firstViewedAt,
        dueDate,
        summary: payments.summary,
        reportStatus: payments.report?.status === 'reported' ? 'reported' : null,
      }),
      documentSpec: localizeDocumentSpec(documentSpec, language, 'invoice'),
      payments: {
        ...payments,
        methods: (plain ? [] : payments.methods).map((method) => ({
          ...method,
          label: localizedPaymentMethodLabel(method.label, language),
          prefillNote: localizedPaymentInstructionText(method.prefillNote, language),
        })),
      },
      trialAttribution,
      plain,
      attachments: plain ? [] : attachments,
    }),
  );
}

async function getConfirmedEstimateDepositPaidCents(invoice: {
  id: string;
  userId: string;
}): Promise<number | null> {
  const estimate = await prisma.estimate.findFirst({
    where: { convertedHostedInvoiceId: invoice.id, userId: invoice.userId },
    select: { id: true, depositCents: true },
  });
  if (!estimate?.depositCents) return null;

  const estimateReport = await prisma.estimateDepositReport.findFirst({
    where: {
      estimateId: estimate.id,
      userId: invoice.userId,
      reportedAmountCents: estimate.depositCents,
      status: 'confirmed',
    },
    select: {
      reportedAmountCents: true,
      method: true,
      note: true,
      reportedAt: true,
    },
  });
  if (!estimateReport) return null;

  const ledgerPayment = await prisma.invoicePaymentReport.findFirst({
    where: {
      invoiceId: invoice.id,
      userId: invoice.userId,
      reportedAmountCents: estimateReport.reportedAmountCents,
      method: estimateReport.method,
      note: estimateReport.note,
      reportedAt: estimateReport.reportedAt,
      status: 'confirmed',
    },
    select: { reportedAmountCents: true },
  });
  return ledgerPayment?.reportedAmountCents ?? null;
}
