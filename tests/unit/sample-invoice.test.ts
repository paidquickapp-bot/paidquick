// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { GET } from '@/app/api/sample-invoice-pdf/route';
import {
  renderGuestInvoicePdf,
  validateGuestInvoicePdfContent,
} from '@/lib/business/guest-invoice-pdf';
import { buildSampleInvoiceDocument } from '@/lib/business/sample-invoice';

describe('sample invoice PDF', () => {
  it('is labeled SAMPLE / MUESTRA in the number, business, lines and notes', () => {
    const en = buildSampleInvoiceDocument('en', new Date('2026-11-20T12:00:00Z'));
    const es = buildSampleInvoiceDocument('es', new Date('2026-11-20T12:00:00Z'));
    const enText = JSON.stringify(en.documentSpec);
    const esText = JSON.stringify(es.documentSpec);
    expect(enText).toContain('SAMPLE-1001');
    expect(enText).toContain('SAMPLE ONLY');
    expect(enText).toContain('(example)');
    expect(esText).toContain('MUESTRA-1001');
    expect(esText).toContain('SOLO MUESTRA');
    expect(en.fileName).toContain('SAMPLE');
    expect(es.fileName).toContain('MUESTRA');
    expect(en.documentSpec.totalCents).toBe(185000);
    expect(() => validateGuestInvoicePdfContent(en.documentSpec)).not.toThrow();
    expect(() => validateGuestInvoicePdfContent(es.documentSpec)).not.toThrow();
  });

  it('renders a real PDF in both languages', async () => {
    for (const language of ['en', 'es'] as const) {
      const bytes = await renderGuestInvoicePdf(buildSampleInvoiceDocument(language).documentSpec);
      expect(String.fromCharCode(...bytes.subarray(0, 5))).toBe('%PDF-');
    }
  }, 30_000);

  it('serves it inline as application/pdf without counting a download', async () => {
    const response = await GET(
      new Request('https://paidquick.test/api/sample-invoice-pdf?lang=es'),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('content-disposition')).toContain('MUESTRA');
  }, 30_000);
});
