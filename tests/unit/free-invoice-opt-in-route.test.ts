// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ upsert: vi.fn(), qaFind: vi.fn() }));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    freeInvoiceEmailOptIn: { upsert: mocks.upsert },
    qaUserAccount: { findFirst: mocks.qaFind },
  },
}));

import { POST } from '@/app/api/free-invoice/opt-in/route';
import { FREE_INVOICE_OPT_IN_TEXT } from '@/lib/contracts/free-invoice-opt-in';

let ip = 0;
function request(body: unknown): Request {
  ip += 1;
  return new Request('https://paidquick.test/api/free-invoice/opt-in', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${ip}` },
    body: JSON.stringify(body),
  });
}

const valid = {
  email: ' Maria@Example.com ',
  consent: true,
  language: 'es',
  sourcePage: '/invoice',
  visitorId: 'visitor_12345678',
};

describe('free invoice email opt-in route', () => {
  beforeEach(() => {
    mocks.upsert.mockReset().mockResolvedValue({});
    mocks.qaFind.mockReset().mockResolvedValue(null);
    process.env.POLSIA_OWNER_EMAIL = 'owner@paidquick.test';
  });

  it('stores email, consent text, time, source page and language; sends nothing', async () => {
    const response = await POST(request(valid));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ status: 'saved' });
    const call = mocks.upsert.mock.calls[0]?.[0];
    expect(call.where).toEqual({ email: 'maria@example.com' });
    expect(call.create).toMatchObject({
      email: 'maria@example.com',
      consentText: FREE_INVOICE_OPT_IN_TEXT.es,
      sourcePage: '/invoice',
      language: 'es',
      visitorId: 'visitor_12345678',
      isInternal: false,
      marketingOptedOutAt: null,
    });
    expect(call.create.consentedAt).toBeInstanceOf(Date);
  });

  it('rejects an unticked box, a bad email and a page with a query string', async () => {
    for (const body of [
      { ...valid, consent: false },
      { ...valid, email: 'not-an-email' },
      { ...valid, sourcePage: '/invoice?email=x@y.com' },
      { ...valid, language: 'fr' },
    ]) {
      const response = await POST(request(body));
      expect(response.status).toBe(400);
    }
    expect(mocks.upsert).not.toHaveBeenCalled();
  });

  it('flags the owner and QA accounts as internal so they are never counted or emailed', async () => {
    await POST(request({ ...valid, email: 'owner@paidquick.test' }));
    expect(mocks.upsert.mock.calls[0]?.[0].create.isInternal).toBe(true);
    mocks.qaFind.mockResolvedValueOnce({ id: 'qa-1' });
    await POST(request({ ...valid, email: 'qa@paidquick.test' }));
    expect(mocks.upsert.mock.calls[1]?.[0].create.isInternal).toBe(true);
  });

  it('uses the exact approved English text', () => {
    expect(FREE_INVOICE_OPT_IN_TEXT.en).toBe(
      'Email me a copy of this invoice and a few short tips on getting paid (optional).',
    );
    expect(FREE_INVOICE_OPT_IN_TEXT.es).toBe(
      'Envíame una copia de esta factura y unos consejos cortos para cobrar (opcional).',
    );
  });
});
