// @polsia:user-owned — policy for the unlimited, no-signup free invoice PDF download.
//
// Free invoice PDFs are unlimited and need no account or email. The only limits
// here are anti-abuse guards on request size and request rate; free-tier
// features are restricted instead (fixed PaidQuick footer, no logo, no accent).

import { applyInvoiceAttribution } from '@/lib/business/invoice-attribution';
import {
  type InvoiceLayoutDocumentSpec,
  invoiceDocumentSpecSchema,
  restrictFreeInvoiceLayout,
} from '@/lib/pdf/invoice-layout';

export const GUEST_INVOICE_DOWNLOAD_MAX_BODY_BYTES = 64 * 1024;
export const GUEST_INVOICE_DOWNLOAD_MAX_LINE_ITEMS = 100;
export const GUEST_INVOICE_DOWNLOAD_MAX_TEXT_LENGTH = 4000;
export const GUEST_INVOICE_DOWNLOAD_RATE_LIMIT = 30;
export const GUEST_INVOICE_DOWNLOAD_RATE_WINDOW_MS = 10 * 60 * 1000;

export type GuestInvoiceDownloadParseResult =
  | { ok: true; document: InvoiceLayoutDocumentSpec }
  | { ok: false; error: string };

function tooLong(value: string | undefined): boolean {
  return typeof value === 'string' && value.length > GUEST_INVOICE_DOWNLOAD_MAX_TEXT_LENGTH;
}

/**
 * Parse a browser-supplied invoice into the free document. Unknown keys such as
 * a logo, accent colour or footer-hiding flag are dropped, the structured layout
 * is forced to the free Classic template, and the PaidQuick attribution is
 * always applied.
 */
export function parseGuestInvoiceDownload(body: unknown): GuestInvoiceDownloadParseResult {
  const parsed = invoiceDocumentSpecSchema.safeParse(body);
  if (!parsed.success) return { ok: false, error: 'invalid_document_spec' };
  const document = restrictFreeInvoiceLayout(parsed.data);
  const layout = document.layout;
  if ((layout?.lineItems.length ?? 0) > GUEST_INVOICE_DOWNLOAD_MAX_LINE_ITEMS) {
    return { ok: false, error: 'Use 100 line items or fewer.' };
  }
  if ((document.lineItems?.length ?? 0) > GUEST_INVOICE_DOWNLOAD_MAX_LINE_ITEMS) {
    return { ok: false, error: 'Use 100 line items or fewer.' };
  }
  const texts = [
    document.title,
    document.subtitle,
    document.notes,
    document.footer,
    ...(document.meta ?? []).flatMap((row) => [row.label, row.value]),
    ...(document.lineItems ?? []).map((item) => item.description),
    ...(layout
      ? [
          layout.notes,
          layout.business.name,
          layout.business.contact,
          layout.business.address,
          layout.client.name,
          layout.client.contact,
          layout.client.address,
          ...layout.lineItems.map((item) => item.description),
          ...layout.paymentInstructions.flatMap((item) => [item.label, item.value, item.detail]),
        ]
      : []),
  ];
  if (texts.some(tooLong)) return { ok: false, error: 'This invoice has too much text.' };
  return { ok: true, document: applyInvoiceAttribution(document, false) };
}

/** Small in-memory sliding-window limiter. Per instance; it only blunts scripted abuse. */
export function createDownloadRateLimiter(
  limit = GUEST_INVOICE_DOWNLOAD_RATE_LIMIT,
  windowMs = GUEST_INVOICE_DOWNLOAD_RATE_WINDOW_MS,
) {
  const hits = new Map<string, number[]>();
  return {
    allow(key: string, now = Date.now()): boolean {
      const recent = (hits.get(key) ?? []).filter((at) => now - at < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      if (hits.size > 5000) {
        for (const [entryKey, times] of hits) {
          if (times.every((at) => now - at >= windowMs)) hits.delete(entryKey);
        }
      }
      return true;
    },
  };
}

export function clientKeyFromHeaders(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')?.split(',', 1)[0]?.trim();
  return forwarded || headers.get('x-real-ip')?.trim() || 'unknown';
}
