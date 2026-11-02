// @polsia:user-owned — owner-confirmed hosted-invoice delivery route coverage.
// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  findInvoice: vi.fn(),
  requireProAccess: vi.fn(),
  resolveRecipient: vi.fn(),
  sendHostedInvoice: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: { hostedInvoice: { findFirst: routeMocks.findInvoice } },
}));
vi.mock('@/lib/business/pro-access', () => ({
  requireProAccess: routeMocks.requireProAccess,
}));
vi.mock('@/lib/business/pro-trial-usage', () => ({
  TrialUsageError: class TrialUsageError extends Error {
    code: string;
    status: number;

    constructor(message: string, code: string, status: number) {
      super(message);
      this.code = code;
      this.status = status;
    }
  },
}));
vi.mock('@/lib/business/saved-client-recipient', () => ({
  resolveSavedClientRecipient: routeMocks.resolveRecipient,
  SavedClientRecipientUnavailableError: class SavedClientRecipientUnavailableError extends Error {},
}));
vi.mock('@/lib/business/hosted-invoice-delivery', () => ({
  sendHostedInvoice: routeMocks.sendHostedInvoice,
  InvoiceRecipientChangedError: class InvoiceRecipientChangedError extends Error {
    recipient: string;

    constructor(recipient: string) {
      super('Recipient changed');
      this.recipient = recipient;
    }
  },
  UnresolvedInvoicePaymentInstructionsError: class UnresolvedInvoicePaymentInstructionsError extends Error {},
}));

import { GET, POST } from '@/app/api/invoices/[id]/send/route';
import { TrialUsageError } from '@/lib/business/pro-trial-usage';
import { TRIAL_EMAIL_VERIFICATION_MESSAGE } from '@/lib/contracts/pro-trial';

const user = { id: 'synthetic-owner' };
const invoice = {
  id: 'synthetic-invoice',
  userId: user.id,
  clientName: 'Synthetic Client',
  clientEmail: 'snapshot@example.test',
  savedClientId: 'saved-client-1',
};

function request(method: 'GET' | 'POST', body?: unknown) {
  return new Request('https://paidquick.test/api/invoices/synthetic-invoice/send', {
    method,
    ...(body
      ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
      : {}),
  });
}

describe('hosted invoice send route', () => {
  beforeEach(() => {
    routeMocks.findInvoice.mockReset().mockResolvedValue(invoice);
    routeMocks.requireProAccess.mockReset().mockResolvedValue(user);
    routeMocks.resolveRecipient.mockReset().mockResolvedValue({
      email: 'current@example.test',
      savedClientId: 'saved-client-1',
      source: 'saved_client',
      snapshotEmail: invoice.clientEmail,
    });
    routeMocks.sendHostedInvoice.mockReset().mockResolvedValue({
      hostedUrl: 'https://paidquick.test/invoice/token',
      portalUrl: 'https://paidquick.test/portal/token',
      sentAt: new Date('2026-10-23T12:00:00.000Z'),
      invoice: { clientEmail: 'current@example.test', invoiceNumber: 'INV-SYNTHETIC' },
    });
  });

  it('previews the current saved-client recipient for the owner', async () => {
    const response = await GET(request('GET'), {
      params: Promise.resolve({ id: invoice.id }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      recipientEmail: 'current@example.test',
      recipientSource: 'saved_client',
    });
    expect(routeMocks.findInvoice).toHaveBeenCalledWith({
      where: { id: invoice.id, userId: user.id },
    });
  });

  it('requires confirmation of the displayed recipient before delivery', async () => {
    const response = await POST(request('POST', {}), {
      params: Promise.resolve({ id: invoice.id }),
    });

    expect(response.status).toBe(400);
    expect(routeMocks.sendHostedInvoice).not.toHaveBeenCalled();
  });

  it('delivers only to the confirmed recipient', async () => {
    const response = await POST(request('POST', { confirmedRecipient: 'current@example.test' }), {
      params: Promise.resolve({ id: invoice.id }),
    });

    expect(response.status).toBe(200);
    expect(routeMocks.sendHostedInvoice).toHaveBeenCalledWith({
      invoiceId: invoice.id,
      userId: user.id,
      confirmedRecipient: 'current@example.test',
    });
  });

  it('returns the verification code so trial invoice dialogs can show inline recovery', async () => {
    routeMocks.sendHostedInvoice.mockRejectedValue(
      new TrialUsageError(TRIAL_EMAIL_VERIFICATION_MESSAGE, 'email_unverified', 403),
    );

    const response = await POST(request('POST', { confirmedRecipient: 'current@example.test' }), {
      params: Promise.resolve({ id: invoice.id }),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: TRIAL_EMAIL_VERIFICATION_MESSAGE,
      code: 'email_unverified',
    });
  });
});
