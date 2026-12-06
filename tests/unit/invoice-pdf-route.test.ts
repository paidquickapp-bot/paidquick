// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  getHostedInvoiceFinancials: vi.fn(),
  holidayPurchaseFindUnique: vi.fn(),
  proTrialFindUnique: vi.fn(),
  qaAccountFindUnique: vi.fn(),
  recordProductEvent: vi.fn(),
  renderDocumentPdf: vi.fn(),
  safeParse: vi.fn(),
  getSessionUser: vi.fn(),
  userFindUnique: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    hostedInvoice: { findUnique: routeMocks.findUnique },
    proHolidayAnnualPurchase: { findUnique: routeMocks.holidayPurchaseFindUnique },
    proTrial: { findUnique: routeMocks.proTrialFindUnique },
    qaUserAccount: { findUnique: routeMocks.qaAccountFindUnique },
    user: { findUnique: routeMocks.userFindUnique },
  },
}));
vi.mock('@/lib/business/hosted-invoice-financials', () => ({
  getHostedInvoiceFinancials: routeMocks.getHostedInvoiceFinancials,
}));
vi.mock('@/lib/business/product-events', () => ({
  recordProductEvent: routeMocks.recordProductEvent,
}));
vi.mock('@/lib/pdf/client', () => ({
  renderDocumentPdf: routeMocks.renderDocumentPdf,
  UnsupportedPdfCharacterError: class UnsupportedPdfCharacterError extends Error {
    codePoint = 0;
  },
}));
vi.mock('@/lib/pdf/schema', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/pdf/schema')>();
  // Keep the real zod schema (other modules extend it) but let the test control parsing.
  const documentSpecSchema = actual.documentSpecSchema.extend({});
  documentSpecSchema.safeParse = routeMocks.safeParse as typeof documentSpecSchema.safeParse;
  return { ...actual, documentSpecSchema };
});
vi.mock('@/lib/require-auth', () => ({
  getSessionUser: routeMocks.getSessionUser,
}));

import { GET } from '@/app/api/invoices/[id]/pdf/route';

const invoice = {
  documentSpec: { lineItems: [] },
  invoiceNumber: 'INV-1042',
};

function request() {
  return GET(new Request('https://paidquick.test/api/invoices/token/pdf'), {
    params: Promise.resolve({ id: 'token' }),
  });
}

describe('invoice PDF download telemetry', () => {
  beforeEach(() => {
    routeMocks.findUnique.mockReset();
    routeMocks.getHostedInvoiceFinancials.mockReset();
    routeMocks.recordProductEvent.mockReset();
    routeMocks.renderDocumentPdf.mockReset();
    routeMocks.safeParse.mockReset();
    routeMocks.getSessionUser.mockReset();
    routeMocks.holidayPurchaseFindUnique.mockReset();
    routeMocks.proTrialFindUnique.mockReset();
    routeMocks.qaAccountFindUnique.mockReset();
    routeMocks.userFindUnique.mockReset();

    routeMocks.findUnique.mockResolvedValue(invoice);
    routeMocks.holidayPurchaseFindUnique.mockResolvedValue(null);
    routeMocks.proTrialFindUnique.mockResolvedValue(null);
    routeMocks.qaAccountFindUnique.mockResolvedValue({ kind: 'pro_business' });
    routeMocks.userFindUnique.mockResolvedValue({
      email: 'owner@example.test',
      emailVerified: true,
    });
    routeMocks.safeParse.mockReturnValue({ success: true, data: invoice.documentSpec });
    routeMocks.getHostedInvoiceFinancials.mockResolvedValue({ document: {} });
    routeMocks.renderDocumentPdf.mockResolvedValue(new Uint8Array([1, 2, 3]));
    routeMocks.getSessionUser.mockResolvedValue({ id: 'user-1' });
    routeMocks.recordProductEvent.mockResolvedValue({ created: true });
  });

  it('records an authenticated event after rendering and keeps the PDF response', async () => {
    const sequence: string[] = [];
    routeMocks.renderDocumentPdf.mockImplementation(async () => {
      sequence.push('render');
      return new Uint8Array([1, 2, 3]);
    });
    routeMocks.recordProductEvent.mockImplementation(async () => {
      sequence.push('event');
      return { created: true };
    });

    const response = await request();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/pdf');
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
    expect(sequence).toEqual(['render', 'event']);
    expect(routeMocks.recordProductEvent).toHaveBeenCalledWith(
      { event: 'pdf_downloaded' },
      'user-1',
    );
  });

  it('records anonymous downloads without an account identity', async () => {
    routeMocks.getSessionUser.mockResolvedValue(null);

    const response = await request();

    expect(response.status).toBe(200);
    expect(routeMocks.recordProductEvent).toHaveBeenCalledWith(
      { event: 'pdf_downloaded' },
      undefined,
    );
  });

  it('does not record an event when PDF generation fails', async () => {
    routeMocks.renderDocumentPdf.mockRejectedValue(new Error('render failed'));

    const response = await request();

    expect(response.status).toBe(500);
    expect(routeMocks.recordProductEvent).not.toHaveBeenCalled();
  });

  it('keeps a successful PDF response when telemetry persistence fails', async () => {
    routeMocks.recordProductEvent.mockRejectedValue(new Error('telemetry unavailable'));

    const response = await request();

    expect(response.status).toBe(200);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });
});
