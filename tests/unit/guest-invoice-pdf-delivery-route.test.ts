// @vitest-environment node
import { inflateSync } from 'node:zlib';
import { PDFDocument } from 'pdf-lib';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findFirst: vi.fn(),
  recordLegacyRetrieval: vi.fn(),
  completeUsage: vi.fn(),
  releaseUsage: vi.fn(),
  reserveUsage: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: { guestInvoiceSession: { findFirst: mocks.findFirst } },
}));
vi.mock('@/lib/business/invoice-pdf-usage', () => ({
  completeInvoicePdfUsage: mocks.completeUsage,
  InvoicePdfUsageInProgressError: class InvoicePdfUsageInProgressError extends Error {},
  InvoicePdfUsageLimitError: class InvoicePdfUsageLimitError extends Error {},
  invoiceUsageIdentityForEmail: vi.fn(() => 'email:synthetic-qa'),
  recordLegacyGuestPdfRetrieval: mocks.recordLegacyRetrieval,
  releaseInvoicePdfUsage: mocks.releaseUsage,
  reserveInvoicePdfUsage: mocks.reserveUsage,
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: vi.fn() }));
vi.mock('@/lib/business/guest-invoice-owner-alert', () => ({
  sendGuestInvoiceOwnerAlert: vi.fn(),
}));
vi.mock('@/lib/business/product-events', () => ({
  recordInvoicePdfDeliveredEvent: vi.fn(),
}));

import { GET } from '@/app/api/guest-invoice/pdf/route';
import { guestInvoiceDeliveryEmail } from '@/lib/business/guest-invoice-email';
import { guestInvoicePdfUrl } from '@/lib/business/guest-invoice-pdf-delivery';
import { type QaEmailCapture, sendLoggedEmail } from '@/lib/email/delivery';

const token = 'synthetic-qa-token-123456789012345678';
const documentSpec = {
  title: 'Invoice INV-QA-20261023',
  meta: [
    { label: 'Invoice number', value: 'INV-QA-20261023' },
    { label: 'Bill to', value: 'Synthetic QA recipient' },
    { label: 'From', value: 'Synthetic QA business' },
  ],
  lineItems: [{ description: 'Synthetic QA line item', quantity: 2, unitAmountCents: 1250 }],
  totalCents: 2500,
  notes: 'Synthetic QA fixture only',
};

function extractPdfText(bytes: Uint8Array): string {
  const source = Buffer.from(bytes).toString('latin1');
  const text: string[] = [];
  for (const match of source.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    const compressed = Buffer.from(match[1] ?? '', 'latin1');
    let content: string;
    try {
      content = inflateSync(compressed).toString('latin1');
    } catch {
      continue;
    }
    for (const [, encoded] of content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)) {
      text.push(Buffer.from(encoded ?? '', 'hex').toString('latin1'));
    }
  }
  return text.join(' ');
}

describe('guest invoice PDF email link delivery', () => {
  beforeEach(() => {
    mocks.findFirst.mockReset();
    mocks.recordLegacyRetrieval.mockReset();
    mocks.completeUsage.mockReset();
    mocks.releaseUsage.mockReset();
    mocks.reserveUsage.mockReset();
    mocks.recordLegacyRetrieval.mockResolvedValue(undefined);
  });

  it('follows the controlled email link to a parseable PDF with the submitted invoice content', async () => {
    const session = {
      id: 'synthetic-qa-session',
      email: 'synthetic-qa-recipient@example.invalid',
      documentSpec,
      fileName: 'synthetic-qa-invoice.pdf',
      verifiedAt: new Date('2026-10-23T10:00:00.000Z'),
      challengeUsedAt: new Date('2026-10-23T10:00:00.000Z'),
      usageCountedAt: new Date('2026-10-23T10:00:00.000Z'),
      deliveryStatus: 'sent',
    };
    mocks.findFirst.mockResolvedValue(session);

    const capturedEmails: QaEmailCapture[] = [];
    const email = guestInvoiceDeliveryEmail({
      fileName: session.fileName,
      pdfUrl: guestInvoicePdfUrl(token),
    });
    expect(email.subject).toBe('Your PaidQuick invoice PDF is ready');
    expect(email.text).toContain(guestInvoicePdfUrl(token));

    await sendLoggedEmail(
      { to: session.email, ...email },
      {
        resolveQaRecipient: async () => ({
          kind: 'user',
          accountId: 'synthetic-qa-account',
          email: session.email,
        }),
        capture: async (entry) => {
          capturedEmails.push(entry);
        },
        handoff: async () => ({ id: 'synthetic-qa-captured-message' }),
      },
    );
    const pdfLink = capturedEmails[0]?.pdfLinks[0]?.url;
    expect(capturedEmails[0]?.subject).toBe('Your PaidQuick invoice PDF is ready');
    expect(pdfLink).toBe(guestInvoicePdfUrl(token));
    if (!pdfLink) throw new Error('Controlled QA email did not contain its PDF link');

    const response = await GET(new Request(pdfLink));
    const bytes = new Uint8Array(await response.arrayBuffer());
    const parsed = await PDFDocument.load(bytes);
    const text = extractPdfText(bytes);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('content-disposition')).toContain(session.fileName);
    expect(bytes.byteLength).toBeGreaterThan(0);
    expect(parsed.getPageCount()).toBeGreaterThan(0);
    expect(text).toContain('INV-QA-20261023');
    expect(text).toContain('Synthetic QA recipient');
    expect(text).toContain('Synthetic QA line item');
    expect(text).toContain('$25.00');
    expect(mocks.findFirst).toHaveBeenCalledTimes(1);
    expect(mocks.recordLegacyRetrieval).toHaveBeenCalledOnce();
  });

  it('rejects incomplete saved invoice content before changing the PDF usage ledger', async () => {
    mocks.findFirst.mockResolvedValue({
      id: 'synthetic-qa-incomplete-session',
      email: 'synthetic-qa-recipient@example.invalid',
      documentSpec: { title: 'Invoice without line items' },
      fileName: 'synthetic-qa-invoice.pdf',
      verifiedAt: new Date('2026-10-23T10:00:00.000Z'),
      challengeUsedAt: new Date('2026-10-23T10:00:00.000Z'),
      usageCountedAt: null,
      deliveryStatus: 'sent',
    });

    const response = await GET(new Request(guestInvoicePdfUrl(token)));
    const body = await response.json();

    expect(response.status).toBe(422);
    expect(body.code).toBe('invoice_content_incomplete');
    expect(body.error).toContain('invoice number, at least one line item, and a total');
    expect(mocks.recordLegacyRetrieval).not.toHaveBeenCalled();
    expect(mocks.reserveUsage).not.toHaveBeenCalled();
    expect(mocks.completeUsage).not.toHaveBeenCalled();
  });
});
