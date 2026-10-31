import { describe, expect, it } from 'vitest';
import { localizeDocumentSpec } from '@/lib/business/document-language';
import {
  createDownloadRateLimiter,
  parseGuestInvoiceDownload,
} from '@/lib/business/guest-invoice-download';
import { isInAppBrowser } from '@/lib/business/in-app-browser';
import { PAIDQUICK_ATTRIBUTION } from '@/lib/business/invoice-attribution';

const documentSpec = {
  title: 'INVOICE',
  meta: [{ label: 'Invoice number', value: 'INV-1' }],
  lineItems: [{ description: 'Lawn care', quantity: 1, unitAmountCents: 5000 }],
  totalCents: 5000,
  footer: 'Thank you for your business.',
};

describe('free invoice download policy', () => {
  it('always adds the PaidQuick footer and drops Pro-only branding', () => {
    const result = parseGuestInvoiceDownload({
      ...documentSpec,
      footer: 'Custom footer',
      logoDataUrl: 'data:image/png;base64,AAAA',
      invoiceAccentColor: '#ff0000',
      hidePaidQuickFooter: true,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.document.footer).toBe(`Custom footer ${PAIDQUICK_ATTRIBUTION}`);
    expect(result.document).not.toHaveProperty('logoDataUrl');
    expect(result.document).not.toHaveProperty('invoiceAccentColor');
  });

  it('cannot strip the attribution by sending it already removed or altered', () => {
    const result = parseGuestInvoiceDownload({
      ...documentSpec,
      footer: 'Made with PaidQuick · paidquickapp.com',
    });
    expect(result.ok && result.document.footer).toBe(PAIDQUICK_ATTRIBUTION);
  });

  it('rejects malformed or oversized invoices', () => {
    expect(parseGuestInvoiceDownload({ title: '' }).ok).toBe(false);
    expect(
      parseGuestInvoiceDownload({
        ...documentSpec,
        lineItems: Array.from({ length: 101 }, () => documentSpec.lineItems[0]),
      }).ok,
    ).toBe(false);
    expect(parseGuestInvoiceDownload({ ...documentSpec, notes: 'x'.repeat(5000) }).ok).toBe(false);
  });

  it('rate limits bursts per client without a monthly allowance', () => {
    const limiter = createDownloadRateLimiter(2, 1000);
    expect(limiter.allow('ip', 0)).toBe(true);
    expect(limiter.allow('ip', 10)).toBe(true);
    expect(limiter.allow('ip', 20)).toBe(false);
    expect(limiter.allow('other-ip', 20)).toBe(true);
    expect(limiter.allow('ip', 1500)).toBe(true);
  });

  it('translates the Spanish footer text and keeps the fixed attribution', () => {
    const spanish = localizeDocumentSpec(
      {
        ...documentSpec,
        footer: `Thank you for your business. Payment is due by the date shown above. ${PAIDQUICK_ATTRIBUTION}`,
      },
      'es',
      'invoice',
    );
    expect(spanish.footer).toContain('Gracias por su preferencia.');
    expect(spanish.footer).toContain(PAIDQUICK_ATTRIBUTION);
  });

  it('recognizes social in-app browsers', () => {
    expect(isInAppBrowser('Mozilla/5.0 (iPhone) musical_ly_35.0 BytedanceWebview')).toBe(true);
    expect(isInAppBrowser('Mozilla/5.0 (iPhone) [FBAN/FBIOS;FBAV/450.0]')).toBe(true);
    expect(isInAppBrowser('Mozilla/5.0 (iPhone) Version/17.0 Mobile Safari/604.1')).toBe(false);
  });
});
