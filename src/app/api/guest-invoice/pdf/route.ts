// @polsia:user-owned — secure token-scoped PDF endpoint used by verified delivery emails.
import 'server-only';

import { NextResponse } from 'next/server';
import {
  GuestInvoicePdfContentError,
  renderGuestInvoicePdf,
  validateGuestInvoicePdfContent,
} from '@/lib/business/guest-invoice-pdf';
import { findGuestInvoiceSessionByToken } from '@/lib/business/guest-invoice-pdf-delivery';
import { applyInvoiceAttribution } from '@/lib/business/invoice-attribution';
import {
  completeInvoicePdfUsage,
  InvoicePdfUsageInProgressError,
  InvoicePdfUsageLimitError,
  invoiceUsageIdentityForEmail,
  recordLegacyGuestPdfRetrieval,
  releaseInvoicePdfUsage,
  reserveInvoicePdfUsage,
} from '@/lib/business/invoice-pdf-usage';
import { FREE_INVOICE_LIMIT_MESSAGE } from '@/lib/contracts/invoice-usage';
import { UnsupportedPdfCharacterError } from '@/lib/pdf/client';
import { invoiceDocumentSpecSchema } from '@/lib/pdf/invoice-layout';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token')?.trim();
  if (!token)
    return NextResponse.json({ error: 'This invoice PDF link is invalid.' }, { status: 400 });

  const session = await findGuestInvoiceSessionByToken(token);
  if (!session || !session.verifiedAt || session.deliveryStatus !== 'sent') {
    return NextResponse.json(
      { error: 'Verify your email before opening this PDF.' },
      { status: 403 },
    );
  }

  const document = invoiceDocumentSpecSchema.safeParse(session.documentSpec);
  if (!document.success)
    return NextResponse.json(
      { error: 'This invoice PDF is no longer available.' },
      { status: 404 },
    );

  try {
    validateGuestInvoicePdfContent(document.data);
  } catch (error) {
    if (error instanceof GuestInvoicePdfContentError) {
      return NextResponse.json(
        { error: error.message, code: 'invoice_content_incomplete' },
        { status: 422 },
      );
    }
    throw error;
  }

  let reservationId: string | null = null;
  try {
    if (session.usageCountedAt) {
      await recordLegacyGuestPdfRetrieval({
        identityKey: invoiceUsageIdentityForEmail(session.email),
        guestInvoiceSessionId: session.id,
      });
      const bytes = await renderGuestInvoicePdf(applyInvoiceAttribution(document.data, false));
      return new NextResponse(Buffer.from(bytes), {
        status: 200,
        headers: {
          'cache-control': 'no-store',
          'content-type': 'application/pdf',
          'content-disposition': `attachment; filename="${session.fileName}"`,
        },
      });
    }
    const reservation = await reserveInvoicePdfUsage({
      identityKey: invoiceUsageIdentityForEmail(session.email),
      guestInvoiceSessionId: session.id,
    });
    if (reservation.status === 'already_completed') {
      const bytes = await renderGuestInvoicePdf(applyInvoiceAttribution(document.data, false));
      return new NextResponse(Buffer.from(bytes), {
        status: 200,
        headers: {
          'cache-control': 'no-store',
          'content-type': 'application/pdf',
          'content-disposition': `attachment; filename="${session.fileName}"`,
        },
      });
    }
    reservationId = reservation.reservationId;
    const bytes = await renderGuestInvoicePdf(applyInvoiceAttribution(document.data, false));
    await completeInvoicePdfUsage(reservationId);
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        'cache-control': 'no-store',
        'content-type': 'application/pdf',
        'content-disposition': `attachment; filename="${session.fileName}"`,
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
    if (error instanceof GuestInvoicePdfContentError) {
      return NextResponse.json(
        { error: error.message, code: 'invoice_content_incomplete' },
        { status: 422 },
      );
    }
    return NextResponse.json(
      {
        error:
          error instanceof UnsupportedPdfCharacterError
            ? 'unsupported_pdf_character'
            : 'pdf_generation_failed',
      },
      { status: error instanceof UnsupportedPdfCharacterError ? 422 : 500 },
    );
  }
}
