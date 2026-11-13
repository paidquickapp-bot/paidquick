// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  recordProductEvent: vi.fn(),
  renderGuestInvoicePdf: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/product-events', () => ({
  recordProductEvent: mocks.recordProductEvent,
  getVisitorIdFromHeaders: (headers: Headers) =>
    headers.get('cookie')?.match(/polsia_vid=([^;]+)/)?.[1],
}));
vi.mock('@/lib/business/guest-invoice-pdf', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/business/guest-invoice-pdf')>()),
  renderGuestInvoicePdf: mocks.renderGuestInvoicePdf,
}));

import { POST as guestDownload } from '@/app/api/guest-invoice/download/route';
import { recordPdfGenerated } from '@/lib/business/pdf-generated-event';

function request(body: unknown) {
  return new Request('https://paidquick.test/api/guest-invoice/download', {
    method: 'POST',
    headers: {
      cookie: 'polsia_vid=visitor_12345678',
      'user-agent': 'Mozilla/5.0',
      'x-forwarded-for': `203.0.113.${Math.floor(Math.random() * 200)}`,
    },
    body: JSON.stringify(body),
  });
}

describe('pdf_generated server event', () => {
  beforeEach(() => {
    mocks.recordProductEvent.mockReset().mockResolvedValue({ created: true });
    mocks.renderGuestInvoicePdf.mockReset().mockResolvedValue(new Uint8Array([37, 80, 68, 70]));
  });

  it('records the surface, visitor id and user agent without invoice content', async () => {
    await recordPdfGenerated(request({}), 'guest_download');
    expect(mocks.recordProductEvent).toHaveBeenCalledWith(
      { event: 'pdf_generated', metadata: { surface: 'guest_download' } },
      undefined,
      { visitorId: 'visitor_12345678', userAgent: 'Mozilla/5.0' },
    );
  });

  it('never throws when recording fails', async () => {
    mocks.recordProductEvent.mockRejectedValue(new Error('database down'));
    await expect(recordPdfGenerated(request({}), 'account', 'user_1')).resolves.toBeUndefined();
  });

  it('counts a successful free no-signup download once', async () => {
    const response = await guestDownload(
      request({
        title: 'INVOICE',
        meta: [{ label: 'Invoice number', value: 'INV-1' }],
        lineItems: [{ description: 'Lawn care', quantity: 1, unitAmountCents: 5000 }],
        totalCents: 5000,
        footer: 'Thank you for your business.',
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(mocks.recordProductEvent).toHaveBeenCalledTimes(1);
    expect(mocks.recordProductEvent.mock.calls[0]?.[0]).toEqual({
      event: 'pdf_generated',
      metadata: { surface: 'guest_download' },
    });
  });

  it('still returns the PDF when recording fails', async () => {
    mocks.recordProductEvent.mockRejectedValue(new Error('database down'));
    const response = await guestDownload(
      request({
        title: 'INVOICE',
        meta: [{ label: 'Invoice number', value: 'INV-2' }],
        lineItems: [{ description: 'Cleaning', quantity: 1, unitAmountCents: 9000 }],
        totalCents: 9000,
        footer: 'Thanks.',
      }),
    );
    expect(response.status).toBe(200);
  });

  it('does not count rejected guest downloads', async () => {
    const response = await guestDownload(request({ not: 'an invoice' }));
    expect(response.status).toBe(400);
    expect(mocks.recordProductEvent).not.toHaveBeenCalled();
  });
});
