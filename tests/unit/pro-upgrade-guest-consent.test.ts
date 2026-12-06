// @polsia:user-owned — guest download consent is explicit and separate from delivery.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  identityUpsert: vi.fn(),
  sessionCreate: vi.fn(),
  sessionUpdate: vi.fn(),
  getUsage: vi.fn(),
  sendEmail: vi.fn(),
  recordEvent: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    guestInvoiceIdentity: { upsert: mocks.identityUpsert },
    guestInvoiceSession: { create: mocks.sessionCreate, update: mocks.sessionUpdate },
  },
}));
vi.mock('@/lib/business/invoice-pdf-usage', () => ({
  FREE_INVOICE_PDF_LIMIT: 3,
  getInvoicePdfUsage: mocks.getUsage,
  invoiceUsageIdentityForEmail: vi.fn(() => 'email-hash'),
}));
vi.mock('@/lib/business/product-events', () => ({
  recordInvoiceEmailSubmittedEvent: mocks.recordEvent,
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: mocks.sendEmail }));
vi.mock('@/lib/business/guest-invoice-email', () => ({
  guestInvoiceConfirmationEmail: vi.fn(() => ({
    subject: 'Confirm',
    html: '<p>confirm</p>',
    text: 'confirm',
  })),
}));

import { POST } from '@/app/api/guest-invoice/challenge/route';

const session = {
  id: 'session-1',
  email: 'person@example.test',
  accessTokenHash: 'hash',
  challengeHash: 'challenge',
  challengeExpiresAt: new Date('2030-10-19T00:00:00.000Z'),
  challengeUsedAt: null,
  verifiedAt: null,
  usageCountedAt: null,
  challengeDeliveryStatus: 'pending',
  deliveryStatus: 'locked',
  marketingOptIn: false,
  marketingOptedInAt: null,
  marketingOptedOutAt: null,
  lastError: null,
  resendCount: 0,
  createdAt: new Date('2026-10-19T00:00:00.000Z'),
  updatedAt: new Date('2026-10-19T00:00:00.000Z'),
  // A complete invoice: the route rejects PDFs without a number, line items and a total.
  documentSpec: {
    title: 'Invoice',
    meta: [{ label: 'Invoice number', value: 'INV-1001' }],
    lineItems: [{ description: 'Lawn mowing', quantity: 1, unitAmountCents: 5000 }],
    totalCents: 5000,
  },
  fileName: 'invoice.pdf',
};

function request(marketingOptIn: boolean): Request {
  return new Request('https://paidquick.test/api/guest-invoice/challenge', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      email: session.email,
      documentSpec: session.documentSpec,
      fileName: session.fileName,
      marketingOptIn,
    }),
  });
}

describe('guest invoice marketing consent', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.identityUpsert.mockResolvedValue({ id: 'identity-1' });
    mocks.sessionCreate.mockResolvedValue(session);
    mocks.sessionUpdate.mockResolvedValue(session);
    mocks.getUsage.mockResolvedValue({ limit: 3, used: 0, reserved: 0, remaining: 3 });
    mocks.sendEmail.mockResolvedValue({ id: 'confirmation-1' });
    mocks.recordEvent.mockResolvedValue(undefined);
  });

  it('records checked consent and unchecked consent exactly as selected without changing delivery', async () => {
    expect((await POST(request(true))).status).toBe(201);
    expect(mocks.sessionCreate.mock.calls[0]?.[0].data).toMatchObject({
      marketingOptIn: true,
      marketingOptedInAt: expect.any(Date),
    });

    mocks.sessionCreate.mockClear();
    expect((await POST(request(false))).status).toBe(201);
    expect(mocks.sessionCreate.mock.calls[0]?.[0].data).toMatchObject({
      marketingOptIn: false,
      marketingOptedInAt: null,
    });
    expect(mocks.sendEmail).toHaveBeenCalledTimes(2);
  });
});
