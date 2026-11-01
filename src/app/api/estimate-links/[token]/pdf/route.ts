// @polsia:user-owned — token-scoped estimate PDF download rendered with the saved template.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure, withTransientDatabaseRetry } from '@/lib/business/api-reliability';
import { localizeDocumentSpec } from '@/lib/business/document-language';
import { projectEstimate } from '@/lib/business/estimate-delivery';
import {
  applyInvoiceAttribution,
  TRIAL_PAIDQUICK_ATTRIBUTION,
} from '@/lib/business/invoice-attribution';
import { listJobAttachments } from '@/lib/business/job-attachments';
import { appendJobAttachmentsToPdf } from '@/lib/business/job-attachments-pdf';
import { getTrialAccountState } from '@/lib/business/pro-trial-usage';
import { prisma } from '@/lib/db';
import { readInvoiceLayout, withParsedLayout } from '@/lib/pdf/invoice-layout';
import { renderInvoicePdf, UnsupportedPdfCharacterError } from '@/lib/pdf/invoice-renderer';

export const dynamic = 'force-dynamic';

function noStoreHeaders(): HeadersInit {
  return { 'cache-control': 'no-store' };
}

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let estimate: Awaited<ReturnType<typeof prisma.estimate.findUnique>>;
  try {
    estimate = await withTransientDatabaseRetry(() =>
      prisma.estimate.findUnique({ where: { token } }),
    );
  } catch (error) {
    logApiFailure('estimate-links.pdf', error);
    return NextResponse.json(
      { error: 'This estimate is temporarily unavailable.' },
      { status: 503, headers: noStoreHeaders() },
    );
  }
  if (!estimate || !estimate.sentAt) {
    return NextResponse.json(
      { error: 'Estimate not found.' },
      { status: 404, headers: noStoreHeaders() },
    );
  }

  try {
    const item = projectEstimate(estimate);
    const layout = readInvoiceLayout(estimate.documentSpec);
    const withLayout = withParsedLayout(
      item.documentSpec,
      layout
        ? { layout: { ...layout, business: { ...layout.business, name: item.senderName } } }
        : null,
    );
    const trialState = await getTrialAccountState(estimate.userId);
    const trialAttribution = Boolean(
      trialState.trial && !trialState.converted && estimate.sentAt >= trialState.trial.startedAt,
    );
    const document = localizeDocumentSpec(
      trialAttribution
        ? applyInvoiceAttribution(withLayout, false, TRIAL_PAIDQUICK_ATTRIBUTION)
        : withLayout,
      item.language,
      'estimate',
    );
    const bytes = await appendJobAttachmentsToPdf(
      await renderInvoicePdf(document),
      await listJobAttachments({ type: 'estimate', id: estimate.id }),
      item.language,
    );
    const safeNumber = estimate.estimateNumber.replace(/[^a-zA-Z0-9-]+/g, '-') || 'estimate';
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        ...noStoreHeaders(),
        'content-type': 'application/pdf',
        'content-disposition': `attachment; filename="paidquick-${safeNumber}.pdf"`,
      },
    });
  } catch (error) {
    if (error instanceof UnsupportedPdfCharacterError) {
      return NextResponse.json(
        { error: 'unsupported_pdf_character', codePoint: error.codePoint },
        { status: 422, headers: noStoreHeaders() },
      );
    }
    logApiFailure('estimate-links.pdf', error);
    return NextResponse.json(
      { error: 'pdf_generation_failed' },
      { status: 500, headers: noStoreHeaders() },
    );
  }
}
