// @polsia:user-owned — authenticated invoice PDF generation with free-plan policy.
import 'server-only';

import { NextResponse } from 'next/server';
import {
  applyInvoiceAttribution,
  DEFAULT_PRO_HIDE_PAIDQUICK_FOOTER,
  referralInvoiceAttribution,
  TRIAL_PAIDQUICK_ATTRIBUTION,
} from '@/lib/business/invoice-attribution';
import {
  completeInvoicePdfUsage,
  InvoicePdfUsageInProgressError,
  InvoicePdfUsageLimitError,
  invoiceUsageIdentityForUser,
  releaseInvoicePdfUsage,
  reserveInvoicePdfUsage,
} from '@/lib/business/invoice-pdf-usage';
import { listJobAttachments } from '@/lib/business/job-attachments';
import { appendJobAttachmentsToPdf } from '@/lib/business/job-attachments-pdf';
import { recordPdfGenerated } from '@/lib/business/pdf-generated-event';
import { hasProEntitlement } from '@/lib/business/pro-access';
import { getTrialAccountState } from '@/lib/business/pro-trial-usage';
import { getReferralFooterCode } from '@/lib/business/referrals';
import { brandedDocumentSpecSchema } from '@/lib/contracts/hosted-invoice';
import { FREE_INVOICE_LIMIT_MESSAGE } from '@/lib/contracts/invoice-usage';
import { jobAttachmentTargetSchema } from '@/lib/contracts/job-attachments';
import { prisma } from '@/lib/db';
import { restrictFreeInvoiceLayout } from '@/lib/pdf/invoice-layout';
import { renderInvoicePdf, UnsupportedPdfCharacterError } from '@/lib/pdf/invoice-renderer';
import { getSessionUser } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to download this invoice PDF.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }
  const parsed = brandedDocumentSpecSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_document_spec' }, { status: 400 });
  }

  let activePro: boolean;
  try {
    activePro = await hasProEntitlement(user);
  } catch {
    return NextResponse.json({ error: 'Unable to verify Pro access right now.' }, { status: 503 });
  }

  const branding = activePro
    ? await prisma.invoiceBrandingSettings.findUnique({
        where: { userId: user.id },
        select: { hidePaidQuickFooter: true },
      })
    : null;
  const trialState = await getTrialAccountState(user.id);
  // Signed-in Free accounts: the "Made with PaidQuick" link is their own Refer & Earn link.
  const freeAttribution =
    !activePro && !trialState.active
      ? referralInvoiceAttribution(await getReferralFooterCode(user))
      : undefined;
  const document = applyInvoiceAttribution(
    parsed.data,
    trialState.active
      ? false
      : activePro && (branding?.hidePaidQuickFooter ?? DEFAULT_PRO_HIDE_PAIDQUICK_FOOTER),
    trialState.active ? TRIAL_PAIDQUICK_ATTRIBUTION : freeAttribution,
  );

  let reservationId: string | null = null;
  try {
    if (!activePro) {
      const reservation = await reserveInvoicePdfUsage({
        identityKey: invoiceUsageIdentityForUser(user.id),
        userId: user.id,
      });
      if (reservation.status === 'already_completed') {
        return NextResponse.json(
          { error: 'This PDF request was already completed.' },
          { status: 409 },
        );
      }
      reservationId = reservation.reservationId;
    }
    // Free accounts get the Classic design only, without logo or custom accent.
    let bytes = await renderInvoicePdf(activePro ? document : restrictFreeInvoiceLayout(document));
    // Pro: job photos and attached PDFs from the editor (?attachments=draft:<id>|estimate:<id>).
    const searchParams = new URL(request.url).searchParams;
    const attachmentParam = searchParams.get('attachments') ?? '';
    const [attachmentType, attachmentId] = attachmentParam.split(':');
    const attachmentTarget = jobAttachmentTargetSchema.safeParse({
      type: attachmentType,
      id: attachmentId,
    });
    if (activePro && attachmentTarget.success) {
      bytes = await appendJobAttachmentsToPdf(
        bytes,
        await listJobAttachments(attachmentTarget.data, user.id),
        searchParams.get('lang') === 'es' ? 'es' : 'en',
      );
    }
    if (!activePro) {
      if (!reservationId) throw new Error('Invoice PDF reservation was not created.');
      await completeInvoicePdfUsage(reservationId);
    }
    void recordPdfGenerated(request, 'account', user.id);
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': 'attachment; filename="paidquick-invoice.pdf"',
        'cache-control': 'no-store',
      },
    });
  } catch (error) {
    if (reservationId) await releaseInvoicePdfUsage(reservationId).catch(() => undefined);
    if (error instanceof InvoicePdfUsageLimitError) {
      return NextResponse.json(
        {
          error: FREE_INVOICE_LIMIT_MESSAGE,
          code: 'free_invoice_limit_reached',
        },
        { status: 429 },
      );
    }
    if (error instanceof InvoicePdfUsageInProgressError) {
      return NextResponse.json(
        { error: error.message, code: 'free_invoice_request_in_progress' },
        { status: 409 },
      );
    }
    if (error instanceof UnsupportedPdfCharacterError) {
      return NextResponse.json(
        { error: 'unsupported_pdf_character', codePoint: error.codePoint },
        { status: 422 },
      );
    }
    return NextResponse.json({ error: 'pdf_generation_failed' }, { status: 500 });
  }
}
