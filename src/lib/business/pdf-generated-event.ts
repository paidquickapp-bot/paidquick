// @polsia:user-owned — server-side count of invoice PDFs that were generated and returned.

import 'server-only';

import { getVisitorIdFromHeaders, recordProductEvent } from '@/lib/business/product-events';

export type PdfGeneratedSurface = 'guest_download' | 'account';

/**
 * Records one `pdf_generated` event after a PDF was built successfully. No invoice content or
 * contact details are stored, only the surface. Tracking must never break a download, so any
 * failure is swallowed, and routes call it without awaiting so it never delays the PDF.
 */
export async function recordPdfGenerated(
  request: Request,
  surface: PdfGeneratedSurface,
  userId?: string,
): Promise<void> {
  try {
    await recordProductEvent({ event: 'pdf_generated', metadata: { surface } }, userId, {
      visitorId: getVisitorIdFromHeaders(request.headers),
      userAgent: request.headers.get('user-agent'),
    });
  } catch {
    // Telemetry is best-effort; the PDF response is already built.
  }
}
