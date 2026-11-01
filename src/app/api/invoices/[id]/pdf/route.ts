// @polsia:user-owned — token-scoped hosted invoice PDF download.
import 'server-only';

import { NextResponse } from 'next/server';
import { localizeDocumentSpec } from '@/lib/business/document-language';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import {
  applyInvoiceAttribution,
  TRIAL_PAIDQUICK_ATTRIBUTION,
} from '@/lib/business/invoice-attribution';
import { listJobAttachments } from '@/lib/business/job-attachments';
import { appendJobAttachmentsToPdf } from '@/lib/business/job-attachments-pdf';
import { getTrialAccountState } from '@/lib/business/pro-trial-usage';
import { recordProductEvent } from '@/lib/business/product-events';
import { prisma } from '@/lib/db';
import { renderInvoicePdf, UnsupportedPdfCharacterError } from '@/lib/pdf/invoice-renderer';
import { documentSpecSchema } from '@/lib/pdf/schema';
import { getSessionUser } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

function fileName(invoiceNumber: string): string {
  const safeNumber = invoiceNumber.replace(/[^a-zA-Z0-9-]+/g, '-') || 'invoice';
  return `paidquick-invoice-${safeNumber}.pdf`;
}

function noStoreHeaders(): HeadersInit {
  return { 'cache-control': 'no-store' };
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: token } = await params;
  const invoice = await prisma.hostedInvoice.findUnique({ where: { token } });
  if (!invoice) {
    return NextResponse.json(
      { error: 'Hosted invoice not found.' },
      { status: 404, headers: noStoreHeaders() },
    );
  }

  const parsedDocument = documentSpecSchema.safeParse(invoice.documentSpec);
  if (!parsedDocument.success) {
    return NextResponse.json(
      { error: 'This hosted invoice is no longer available.' },
      { status: 404, headers: noStoreHeaders() },
    );
  }

  try {
    const [financials, trialState] = await Promise.all([
      getHostedInvoiceFinancials(invoice),
      getTrialAccountState(invoice.userId),
    ]);
    const attributedDocument =
      trialState.trial &&
      !trialState.converted &&
      invoice.sentAt &&
      invoice.sentAt >= trialState.trial.startedAt
        ? applyInvoiceAttribution(financials.document, false, TRIAL_PAIDQUICK_ATTRIBUTION)
        : financials.document;
    const document = localizeDocumentSpec(
      attributedDocument,
      invoice.language === 'es' ? 'es' : 'en',
      'invoice',
    );
    const bytes = await appendJobAttachmentsToPdf(
      await renderInvoicePdf(document),
      await listJobAttachments({ type: 'invoice', id: invoice.id }),
      invoice.language === 'es' ? 'es' : 'en',
    );
    try {
      const user = await getSessionUser();
      // ProductEvent.occurredAt is intentionally database-generated. This
      // event is recorded only after PDF bytes were rendered successfully.
      await recordProductEvent({ event: 'pdf_downloaded' }, user?.id);
    } catch {
      // PDF downloads must remain successful when telemetry is unavailable.
    }
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        ...noStoreHeaders(),
        'content-type': 'application/pdf',
        'content-disposition': `attachment; filename="${fileName(invoice.invoiceNumber)}"`,
      },
    });
  } catch (error) {
    if (error instanceof UnsupportedPdfCharacterError) {
      return NextResponse.json(
        { error: 'unsupported_pdf_character', codePoint: error.codePoint },
        { status: 422, headers: noStoreHeaders() },
      );
    }
    return NextResponse.json(
      { error: 'pdf_generation_failed' },
      { status: 500, headers: noStoreHeaders() },
    );
  }
}
