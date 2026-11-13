// @polsia:user-owned — instant, unlimited free invoice PDF download (no account, no email).
import 'server-only';

import { NextResponse } from 'next/server';
import {
  clientKeyFromHeaders,
  createDownloadRateLimiter,
  GUEST_INVOICE_DOWNLOAD_MAX_BODY_BYTES,
  parseGuestInvoiceDownload,
} from '@/lib/business/guest-invoice-download';
import {
  GuestInvoicePdfContentError,
  renderGuestInvoicePdf,
} from '@/lib/business/guest-invoice-pdf';
import { recordPdfGenerated } from '@/lib/business/pdf-generated-event';
import { UnsupportedPdfCharacterError } from '@/lib/pdf/client';

export const dynamic = 'force-dynamic';

const limiter = createDownloadRateLimiter();

export async function POST(request: Request) {
  if (!limiter.allow(clientKeyFromHeaders(request.headers))) {
    return NextResponse.json(
      { error: 'Too many downloads in a short time. Wait a few minutes and try again.' },
      { status: 429 },
    );
  }

  const text = await request.text().catch(() => '');
  if (new TextEncoder().encode(text).byteLength > GUEST_INVOICE_DOWNLOAD_MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'This invoice is too large to download.' }, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = parseGuestInvoiceDownload(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const bytes = await renderGuestInvoicePdf(parsed.document);
    void recordPdfGenerated(request, 'guest_download');
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        'cache-control': 'no-store',
        'content-type': 'application/pdf',
        'content-disposition': 'attachment; filename="paidquick-invoice.pdf"',
      },
    });
  } catch (error) {
    if (error instanceof GuestInvoicePdfContentError) {
      return NextResponse.json(
        { error: error.message, code: 'invoice_content_incomplete' },
        { status: 422 },
      );
    }
    if (error instanceof UnsupportedPdfCharacterError) {
      return NextResponse.json(
        {
          error:
            'Your invoice has a character the PDF font cannot print. Remove emoji or unusual symbols and try again.',
          codePoint: error.codePoint,
        },
        { status: 422 },
      );
    }
    return NextResponse.json(
      { error: 'We could not generate that PDF. Try again.' },
      { status: 500 },
    );
  }
}
