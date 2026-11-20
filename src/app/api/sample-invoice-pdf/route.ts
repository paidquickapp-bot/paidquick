// @polsia:user-owned — "See a sample PDF": a fixed, clearly labeled example invoice.
// Not a visitor's invoice, so it is not counted as a generated or downloaded PDF.
import 'server-only';

import { NextResponse } from 'next/server';
import { renderGuestInvoicePdf } from '@/lib/business/guest-invoice-pdf';
import {
  buildSampleInvoiceDocument,
  type SampleInvoiceLanguage,
} from '@/lib/business/sample-invoice';

export const dynamic = 'force-dynamic';

const cache = new Map<string, Promise<Uint8Array>>();

function samplePdf(language: SampleInvoiceLanguage): Promise<Uint8Array> {
  const day = new Date().toISOString().slice(0, 10);
  const key = `${language}:${day}`;
  let pending = cache.get(key);
  if (!pending) {
    if (cache.size > 8) cache.clear();
    pending = renderGuestInvoicePdf(buildSampleInvoiceDocument(language).documentSpec);
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return pending;
}

export async function GET(request: Request) {
  const language: SampleInvoiceLanguage =
    new URL(request.url).searchParams.get('lang') === 'es' ? 'es' : 'en';
  try {
    const bytes = await samplePdf(language);
    const { fileName } = buildSampleInvoiceDocument(language);
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        'cache-control': 'public, max-age=3600',
        'content-type': 'application/pdf',
        'content-disposition': `inline; filename="${fileName}"`,
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'We could not open the sample. Try again.' },
      { status: 500 },
    );
  }
}
