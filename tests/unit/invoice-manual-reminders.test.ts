// @polsia:user-owned — manual invoice reminder recipient and retry coverage.
// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findInvoice: vi.fn(),
  resolveRecipient: vi.fn(),
  getFinancials: vi.fn(),
  stateUpsert: vi.fn(),
  stateUpdateMany: vi.fn(),
  stateFindUnique: vi.fn(),
  stateUpdate: vi.fn(),
  deliveryCreate: vi.fn(),
  deliveryUpdate: vi.fn(),
  deliveryFindMany: vi.fn(),
  invoiceUpdate: vi.fn(),
  sendEmail: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/pro-trial-usage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/business/pro-trial-usage')>()),
  // No trial in these scenarios: sending is never limited by the Pro trial.
  reserveTrialUsage: vi.fn(async (_userId: string, kind: 'send' | 'reminder') => ({
    trialId: null,
    kind,
    reserved: false,
  })),
  releaseTrialUsage: vi.fn(async () => undefined),
}));
vi.mock('@/lib/db', () => ({
  prisma: {
    hostedInvoice: { findFirst: mocks.findInvoice, update: mocks.invoiceUpdate },
    invoiceManualReminderState: {
      upsert: mocks.stateUpsert,
      updateMany: mocks.stateUpdateMany,
      findUnique: mocks.stateFindUnique,
      update: mocks.stateUpdate,
    },
    invoiceManualReminderDelivery: {
      create: mocks.deliveryCreate,
      update: mocks.deliveryUpdate,
      findMany: mocks.deliveryFindMany,
    },
  },
}));
vi.mock('@/lib/business/canonical-url', () => ({
  CANONICAL_ORIGIN: 'https://paidquick.test',
  canonicalUrl: (path: string) => `https://paidquick.test${path}`,
  hostedInvoicePath: (token: string) => `/invoice/${token}`,
}));
vi.mock('@/lib/business/hosted-invoice-financials', () => ({
  getHostedInvoiceFinancials: mocks.getFinancials,
}));
vi.mock('@/lib/business/pro-access', () => ({
  requireProAccess: vi.fn().mockResolvedValue({ id: 'owner-1' }),
}));
vi.mock('@/lib/business/saved-client-recipient', () => ({
  resolveSavedClientRecipient: mocks.resolveRecipient,
  SavedClientRecipientUnavailableError: class SavedClientRecipientUnavailableError extends Error {},
}));
vi.mock('@/lib/email/delivery', () => ({ sendAcceptedEmail: mocks.sendEmail }));
vi.mock('@/lib/email/templates', () => ({
  manualInvoiceReminderEmail: vi.fn((input: Record<string, unknown>) => ({
    subject: 'Reminder',
    html: JSON.stringify(input),
    text: JSON.stringify(input),
  })),
}));

import { POST } from '@/app/api/invoices/[id]/reminders/manual/route';
import { manualInvoiceReminderEmail } from '@/lib/email/templates';

const invoice = {
  id: 'invoice-1',
  userId: 'owner-1',
  clientName: 'QA Client',
  clientEmail: 'older-snapshot@example.test',
  savedClientId: 'saved-client-1',
  senderName: 'PaidQuick',
  invoiceNumber: 'INV-TEST-4',
  token: 'secure-token',
};

function request(confirmedRecipient: string) {
  return new Request('http://localhost/api/invoices/invoice-1/reminders/manual', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ confirmedRecipient }),
  });
}

describe('manual invoice reminder route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findInvoice.mockResolvedValue(invoice);
    mocks.resolveRecipient.mockResolvedValue({
      email: 'william@investwisepartners.com',
      savedClientId: 'saved-client-1',
      source: 'saved_client',
      snapshotEmail: invoice.clientEmail,
    });
    mocks.getFinancials.mockResolvedValue({
      currency: 'USD',
      payments: { summary: { remainingCents: 4200 } },
    });
    mocks.stateUpsert.mockResolvedValue({});
    mocks.stateUpdateMany.mockResolvedValue({ count: 1 });
    mocks.stateFindUnique.mockResolvedValue({ lastAttemptAt: new Date(), lockUntil: null });
    mocks.stateUpdate.mockResolvedValue({});
    mocks.deliveryCreate.mockResolvedValue({ id: 'delivery-1' });
    mocks.deliveryUpdate.mockResolvedValue({});
    mocks.deliveryFindMany.mockResolvedValue([]);
    mocks.invoiceUpdate.mockResolvedValue(invoice);
    mocks.sendEmail.mockResolvedValue({ id: 'accepted-1' });
  });

  it('sends the confirmed current saved email with invoice number, remaining balance and secure link', async () => {
    const response = await POST(request('william@investwisepartners.com'), {
      params: Promise.resolve({ id: invoice.id }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      invoiceNumber: invoice.invoiceNumber,
      recipient: 'william@investwisepartners.com',
      remainingCents: 4200,
      hostedUrl: 'https://paidquick.test/invoice/secure-token',
    });
    expect(mocks.sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'william@investwisepartners.com' }),
    );
    expect(manualInvoiceReminderEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        invoiceNumber: invoice.invoiceNumber,
        remainingCents: 4200,
        hostedUrl: 'https://paidquick.test/invoice/secure-token',
      }),
    );
    expect(mocks.deliveryCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          recipient: 'william@investwisepartners.com',
          balanceCents: 4200,
          attemptedAt: expect.any(Date),
        }),
      }),
    );
    expect(mocks.deliveryUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'delivery-1' },
        data: expect.objectContaining({ sentAt: expect.any(Date) }),
      }),
    );
  });

  it('uses a freshly recalculated remaining balance after the server cooldown claim', async () => {
    mocks.getFinancials
      .mockResolvedValueOnce({
        currency: 'USD',
        payments: { summary: { remainingCents: 4200 } },
      })
      .mockResolvedValueOnce({
        currency: 'USD',
        payments: { summary: { remainingCents: 1800 } },
      });

    const response = await POST(request('william@investwisepartners.com'), {
      params: Promise.resolve({ id: invoice.id }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ remainingCents: 1800 });
    expect(mocks.deliveryCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ balanceCents: 1800 }) }),
    );
    expect(manualInvoiceReminderEmail).toHaveBeenCalledWith(
      expect.objectContaining({ remainingCents: 1800 }),
    );
  });

  it('does not send when the current recipient differs from the confirmed address', async () => {
    const response = await POST(request('older-snapshot@example.test'), {
      params: Promise.resolve({ id: invoice.id }),
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      recipient: 'william@investwisepartners.com',
    });
    expect(mocks.sendEmail).not.toHaveBeenCalled();
    expect(mocks.deliveryCreate).not.toHaveBeenCalled();
  });

  it('blocks a rapid repeat attempt with server cooldown feedback', async () => {
    mocks.stateUpdateMany.mockResolvedValue({ count: 0 });
    mocks.stateFindUnique.mockResolvedValue({
      lastAttemptAt: new Date(),
      lockUntil: new Date(Date.now() + 45_000),
    });

    const response = await POST(request('william@investwisepartners.com'), {
      params: Promise.resolve({ id: invoice.id }),
    });

    expect(response.status).toBe(429);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringContaining('Try again in'),
      retryAfterSeconds: expect.any(Number),
    });
    expect(mocks.sendEmail).not.toHaveBeenCalled();
    expect(mocks.deliveryCreate).not.toHaveBeenCalled();
  });

  it('records delivery errors and returns a retryable failure to the owner', async () => {
    mocks.sendEmail.mockRejectedValue(new Error('proxy unavailable'));
    const response = await POST(request('william@investwisepartners.com'), {
      params: Promise.resolve({ id: invoice.id }),
    });

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringContaining('failed attempt was recorded'),
    });
    expect(mocks.deliveryUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'delivery-1' },
        data: { lastError: 'proxy unavailable' },
      }),
    );
  });
});
