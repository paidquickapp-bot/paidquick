// @polsia:user-owned — anonymous invoice PDF confirmation and delivery ordering coverage.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  findFirst: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
  updateMany: vi.fn(),
  getInvoicePdfUsage: vi.fn(),
  reserveInvoicePdfUsage: vi.fn(),
  completeInvoicePdfUsage: vi.fn(),
  holdInvoicePdfUsage: vi.fn(),
  releaseInvoicePdfUsage: vi.fn(),
  consumeInvoicePdfUsage: vi.fn(),
  renderGuestInvoicePdf: vi.fn(),
  sendEmail: vi.fn(),
  recordEmailSubmitted: vi.fn(),
  recordEmailVerified: vi.fn(),
  recordPdfDelivered: vi.fn(),
  sendOwnerAlert: vi.fn(),
  identityUpsert: vi.fn(),
  confirmationEmail: vi.fn(),
  deliveryEmail: vi.fn(),
}));
const usageState = vi.hoisted(() => ({ used: 0, remaining: 3 }));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    guestInvoiceIdentity: { upsert: mocks.identityUpsert },
    guestInvoiceSession: {
      create: mocks.create,
      findFirst: mocks.findFirst,
      findUnique: mocks.findUnique,
      update: mocks.update,
      updateMany: mocks.updateMany,
    },
  },
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: mocks.sendEmail }));
vi.mock('@/lib/pdf/client', () => ({
  UnsupportedPdfCharacterError: class UnsupportedPdfCharacterError extends Error {},
}));
vi.mock('@/lib/business/guest-invoice-pdf', () => ({
  GuestInvoicePdfContentError: class GuestInvoicePdfContentError extends Error {},
  renderGuestInvoicePdf: mocks.renderGuestInvoicePdf,
  validateGuestInvoicePdfContent: vi.fn(),
}));
vi.mock('@/lib/business/invoice-pdf-usage', () => ({
  FREE_INVOICE_PDF_LIMIT: 3,
  InvoicePdfUsageLimitError: class InvoicePdfUsageLimitError extends Error {},
  InvoicePdfUsageInProgressError: class InvoicePdfUsageInProgressError extends Error {},
  getInvoicePdfUsage: mocks.getInvoicePdfUsage,
  reserveInvoicePdfUsage: mocks.reserveInvoicePdfUsage,
  completeInvoicePdfUsage: mocks.completeInvoicePdfUsage,
  holdInvoicePdfUsage: mocks.holdInvoicePdfUsage,
  releaseInvoicePdfUsage: mocks.releaseInvoicePdfUsage,
  consumeInvoicePdfUsage: mocks.consumeInvoicePdfUsage,
  invoiceUsageIdentityForEmail: vi.fn(() => 'email-hash'),
}));
vi.mock('@/lib/business/product-events', () => ({
  recordInvoiceEmailSubmittedEvent: mocks.recordEmailSubmitted,
  recordInvoiceEmailVerifiedEvent: mocks.recordEmailVerified,
  recordInvoicePdfDeliveredEvent: mocks.recordPdfDelivered,
}));
vi.mock('@/lib/business/guest-invoice-email', () => ({
  guestInvoiceConfirmationEmail: mocks.confirmationEmail,
  guestInvoiceDeliveryEmail: mocks.deliveryEmail,
}));
vi.mock('@/lib/business/guest-invoice-owner-alert', () => ({
  sendGuestInvoiceOwnerAlert: mocks.sendOwnerAlert,
}));

import { POST as submitEmail } from '@/app/api/guest-invoice/challenge/route';
import {
  POST as confirmEmail,
  GET as previewConfirmation,
} from '@/app/api/guest-invoice/confirm/route';
import { POST as recoverEmail } from '@/app/api/guest-invoice/recover/route';
import { deliverGuestInvoicePdf } from '@/lib/business/guest-invoice-pdf-delivery';
import { hashGuestSecret } from '@/lib/business/guest-invoice-verification';
import { InvoicePdfUsageLimitError } from '@/lib/business/invoice-pdf-usage';
import { FREE_INVOICE_LIMIT_MESSAGE } from '@/lib/contracts/invoice-usage';

const requestToken = 'request-token-123456789012345678';
const confirmationToken = 'confirmation-token-123456789012345678';
const documentSpec = { title: 'Invoice', lineItems: [] };
const baseSession = {
  id: 'request-123',
  accessTokenHash: hashGuestSecret(requestToken),
  email: 'person@example.test',
  documentSpec,
  fileName: 'paidquick-invoice.pdf',
  challengeHash: hashGuestSecret(confirmationToken),
  challengeExpiresAt: new Date('2030-10-18T13:00:00.000Z'),
  challengeUsedAt: null,
  verifiedAt: null,
  usageCountedAt: null,
  challengeDeliveryStatus: 'sent',
  deliveryStatus: 'locked',
  marketingOptIn: false,
  marketingOptedInAt: null,
  marketingOptedOutAt: null,
  lastError: null,
  resendCount: 0,
  createdAt: new Date('2026-10-18T10:00:00.000Z'),
  updatedAt: new Date('2026-10-18T11:00:00.000Z'),
};

function jsonRequest(path: string, body: unknown): Request {
  return new Request(`https://paidquick.test${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function confirmationRequest(
  token = confirmationToken,
  requestToken?: string,
  origin = 'https://paidquick.test',
): Request {
  const query = new URLSearchParams({ token });
  if (requestToken) query.set('request', requestToken);
  return new Request(`${origin}/api/guest-invoice/confirm?${query.toString()}`);
}

function confirmationPostRequest(token = confirmationToken, requestToken?: string): Request {
  const body = new URLSearchParams({ token });
  if (requestToken) body.set('request', requestToken);
  return new Request('https://paidquick.test/api/guest-invoice/confirm', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
}

function recoveryRequest(requestToken: string): Request {
  return new Request('https://paidquick.test/api/guest-invoice/recover', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ request: requestToken }),
  });
}

function recoveryConfirmationRequest(confirmation: string): Request {
  return new Request('https://paidquick.test/api/guest-invoice/recover', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ confirmation }),
  });
}

describe('guest invoice confirmation and delivery', () => {
  beforeEach(() => {
    usageState.used = 0;
    usageState.remaining = 3;
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.getInvoicePdfUsage.mockImplementation(async () => ({
      limit: 3,
      used: usageState.used,
      remaining: usageState.remaining,
      reserved: 0,
      periodKey: '2026-10',
    }));
    mocks.reserveInvoicePdfUsage.mockResolvedValue({
      status: 'reserved',
      reservationId: 'reservation-1',
      periodKey: '2026-10',
    });
    mocks.completeInvoicePdfUsage.mockImplementation(async () => {
      usageState.used += 1;
      usageState.remaining -= 1;
    });
    mocks.holdInvoicePdfUsage.mockResolvedValue(undefined);
    mocks.releaseInvoicePdfUsage.mockResolvedValue(undefined);
    mocks.create.mockResolvedValue(baseSession);
    mocks.findFirst.mockResolvedValue(baseSession);
    mocks.update.mockResolvedValue(baseSession);
    mocks.updateMany.mockResolvedValue({ count: 1 });
    mocks.renderGuestInvoicePdf.mockResolvedValue(new Uint8Array([1, 2, 3]));
    mocks.consumeInvoicePdfUsage.mockResolvedValue(undefined);
    mocks.sendEmail.mockResolvedValue({ id: 'provider-message-1' });
    mocks.sendOwnerAlert.mockResolvedValue(undefined);
    mocks.identityUpsert.mockResolvedValue({ id: 'identity-1' });
    mocks.confirmationEmail.mockImplementation((url: string) => ({
      subject: 'Confirm',
      html: `<a href="${url}">Confirm</a>`,
      text: url,
    }));
    mocks.deliveryEmail.mockReturnValue({ subject: 'PDF', html: '<p>PDF</p>', text: 'PDF' });
    mocks.recordEmailSubmitted.mockResolvedValue(undefined);
    mocks.recordEmailVerified.mockResolvedValue(undefined);
    mocks.recordPdfDelivered.mockResolvedValue(undefined);
  });

  it('sends a link, not a code, and records email submission after acceptance', async () => {
    const initialRequestToken = 'initial-request-token-123456789012345678';
    const response = await submitEmail(
      jsonRequest('/api/guest-invoice/challenge', {
        email: baseSession.email,
        documentSpec,
        fileName: baseSession.fileName,
        requestToken: initialRequestToken,
        marketingOptIn: false,
      }),
    );

    expect(response.status).toBe(201);
    const responsePayload = await response.json();
    expect(responsePayload.token).toBe(initialRequestToken);
    const confirmationUrl = mocks.confirmationEmail.mock.calls[0]?.[0] as string;
    expect(confirmationUrl).toContain('/confirm?token=');
    expect(new URL(confirmationUrl).searchParams.get('request')).toBe(responsePayload.token);
    expect(new Date(responsePayload.expiresAt).getTime()).toBeGreaterThan(
      Date.now() + 23 * 60 * 60 * 1000,
    );
    expect(mocks.recordEmailSubmitted).toHaveBeenCalledWith(baseSession.id);
    expect(mocks.recordEmailSubmitted.mock.invocationCallOrder[0]).toBeGreaterThan(
      mocks.sendEmail.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('reuses the same active challenge and email for a repeated initial request token', async () => {
    const initialRequestToken = 'duplicate-request-token-123456789012345678';
    const existingSession = {
      ...baseSession,
      accessTokenHash: hashGuestSecret(initialRequestToken),
      documentSpec: { ...documentSpec, footer: 'Made with PaidQuick · paidquickapp.com' },
      challengeDeliveryStatus: 'sent',
    };
    mocks.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(existingSession);
    const body = {
      email: baseSession.email,
      documentSpec,
      fileName: baseSession.fileName,
      requestToken: initialRequestToken,
      marketingOptIn: false,
    };

    const first = await submitEmail(jsonRequest('/api/guest-invoice/challenge', body));
    const repeated = await submitEmail(jsonRequest('/api/guest-invoice/challenge', body));

    expect(first.status).toBe(201);
    expect(repeated.status).toBe(200);
    const firstBody = await first.json();
    const repeatedBody = await repeated.json();
    expect(repeatedBody.token).toBe(firstBody.token);
    expect(repeatedBody.expiresAt).toBe(existingSession.challengeExpiresAt.toISOString());
    expect(mocks.create).toHaveBeenCalledOnce();
    expect(mocks.sendEmail).toHaveBeenCalledOnce();
    expect(mocks.confirmationEmail).toHaveBeenCalledOnce();
  });

  it('replaces an expired challenge with a fresh link and invalidates the old secret', async () => {
    const expiredToken = 'expired-confirmation-token-123456789012345678';
    const freshToken = 'fresh-confirmation-token-123456789012345678';
    const expiredSession = {
      ...baseSession,
      challengeHash: hashGuestSecret(expiredToken),
      challengeExpiresAt: new Date('2026-10-18T11:00:00.000Z'),
    };
    const freshSession = {
      ...expiredSession,
      challengeHash: hashGuestSecret(freshToken),
      challengeExpiresAt: new Date('2026-10-18T12:10:00.000Z'),
    };
    mocks.findUnique.mockResolvedValue(expiredSession);
    mocks.update.mockResolvedValue(freshSession);

    const response = await submitEmail(
      jsonRequest('/api/guest-invoice/challenge', {
        email: expiredSession.email,
        documentSpec,
        fileName: expiredSession.fileName,
        token: requestToken,
        marketingOptIn: false,
      }),
    );

    expect(response.status).toBe(201);
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: expiredSession.id },
        data: expect.objectContaining({ challengeHash: expect.not.stringContaining(expiredToken) }),
      }),
    );
    // The second argument is the email language, read from the stored (English) document.
    expect(mocks.confirmationEmail).toHaveBeenCalledWith(expect.stringContaining('token='), 'en');
    expect(mocks.confirmationEmail.mock.calls[0]?.[0]).not.toContain(expiredToken);
    expect(mocks.sendEmail).toHaveBeenCalledOnce();
  });

  it('accepts the resent email link through browser GET and POST, then delivers the PDF', async () => {
    const expiredSession = {
      ...baseSession,
      challengeHash: hashGuestSecret('expired-confirmation-token-123456789012345678'),
      challengeExpiresAt: new Date('2026-10-18T11:00:00.000Z'),
    };
    const resentSession = {
      ...expiredSession,
      challengeExpiresAt: new Date('2030-10-18T13:10:00.000Z'),
    };
    const verifiedSession = {
      ...resentSession,
      challengeUsedAt: new Date('2026-10-18T12:01:00.000Z'),
      verifiedAt: new Date('2026-10-18T12:01:00.000Z'),
      deliveryStatus: 'ready',
    };
    mocks.findUnique.mockResolvedValue(expiredSession);
    mocks.update.mockResolvedValue(resentSession);

    const resend = await submitEmail(
      jsonRequest('/api/guest-invoice/challenge', {
        email: expiredSession.email,
        documentSpec,
        fileName: expiredSession.fileName,
        token: requestToken,
        marketingOptIn: false,
      }),
    );
    const resendPayload = await resend.json();
    const confirmationUrl = mocks.confirmationEmail.mock.calls[0]?.[0] as string;
    const freshConfirmationToken = new URL(confirmationUrl).searchParams.get('token');
    if (!freshConfirmationToken)
      throw new Error('Resend email did not include a confirmation token');

    expect(resendPayload.status).toBe('awaiting_verification');
    expect(freshConfirmationToken).not.toBe('expired-confirmation-token-123456789012345678');

    mocks.findFirst.mockResolvedValueOnce(null);
    const oldLink = await previewConfirmation(
      confirmationRequest('expired-confirmation-token-123456789012345678', requestToken),
    );
    expect(oldLink.status).toBe(404);
    await expect(oldLink.text()).resolves.toContain('Resend link');

    const currentSession = {
      ...resentSession,
      challengeHash: hashGuestSecret(freshConfirmationToken),
    };
    mocks.findFirst
      .mockResolvedValueOnce(currentSession)
      .mockResolvedValueOnce(currentSession)
      .mockResolvedValue(verifiedSession);
    const preview = await previewConfirmation(new Request(confirmationUrl));
    expect(preview.status).toBe(200);
    const previewBody = await preview.text();
    expect(previewBody).toContain('Confirm email and send PDF');
    expect(previewBody).toContain(`name="token" value="${freshConfirmationToken}"`);
    expect(previewBody).toContain(`name="request" value="${requestToken}"`);
    expect(mocks.renderGuestInvoicePdf).not.toHaveBeenCalled();

    const freshLink = await confirmEmail(
      confirmationPostRequest(freshConfirmationToken, requestToken),
    );

    expect(freshLink.status).toBe(303);
    expect(freshLink.headers.get('location')).toContain(
      'https://www.paidquickapp.com/invoice/confirmation',
    );
    expect(mocks.renderGuestInvoicePdf).toHaveBeenCalledOnce();
    expect(mocks.renderGuestInvoicePdf.mock.calls[0]?.[0].footer).toBe(
      'Made with PaidQuick · paidquickapp.com',
    );
    expect(mocks.sendEmail).toHaveBeenCalledTimes(2);
  });

  it('reissues a stale-link request from stored context and keeps recovery retryable', async () => {
    const staleSession = {
      ...baseSession,
      challengeExpiresAt: new Date('2026-10-18T11:00:00.000Z'),
    };
    mocks.findUnique.mockResolvedValue(staleSession);
    mocks.update.mockResolvedValue(staleSession);
    const before = await mocks.getInvoicePdfUsage();

    const recovered = await recoverEmail(recoveryRequest(requestToken));

    expect(recovered.status).toBe(200);
    await expect(recovered.text()).resolves.toContain('A new confirmation link is on its way');
    await expect(mocks.getInvoicePdfUsage()).resolves.toEqual(before);
    expect(mocks.confirmationEmail).toHaveBeenCalledWith(
      expect.stringContaining(`request=${requestToken}`),
      'en',
    );
    expect(mocks.renderGuestInvoicePdf).not.toHaveBeenCalled();

    mocks.sendEmail.mockRejectedValueOnce(new Error('provider rejected'));
    const failedRecovery = await recoverEmail(recoveryRequest(requestToken));
    expect(failedRecovery.status).toBe(502);
    const failedRecoveryBody = await failedRecovery.text();
    expect(failedRecoveryBody).toContain('Try again shortly.');
    expect(failedRecoveryBody).toContain('Resend link');
    expect(mocks.renderGuestInvoicePdf).not.toHaveBeenCalled();
  });

  it('restores the expired challenge when replacement email delivery fails so resend remains retryable', async () => {
    const expiredSession = {
      ...baseSession,
      challengeExpiresAt: new Date('2026-10-18T11:00:00.000Z'),
    };
    mocks.findUnique.mockResolvedValue(expiredSession);
    mocks.sendEmail.mockRejectedValueOnce(new Error('email provider rejected the message'));

    const response = await submitEmail(
      jsonRequest('/api/guest-invoice/challenge', {
        email: expiredSession.email,
        documentSpec,
        fileName: expiredSession.fileName,
        token: requestToken,
        marketingOptIn: false,
      }),
    );

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      error: 'We could not send a new confirmation link. No changes were made. Try again.',
    });
    expect(mocks.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: expiredSession.id,
          challengeHash: expect.any(String),
        }),
        data: expect.objectContaining({
          challengeHash: expiredSession.challengeHash,
          challengeExpiresAt: expiredSession.challengeExpiresAt,
        }),
      }),
    );
  });

  it('denies delivery before confirmation without rendering or sending a PDF', async () => {
    const result = await deliverGuestInvoicePdf(requestToken);

    expect(result).toEqual({
      ok: false,
      status: 403,
      error: 'Verify your email before sending the PDF.',
    });
    expect(mocks.renderGuestInvoicePdf).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it('does not consume a scanner-like GET, then delivers once after deliberate confirmation', async () => {
    const verifiedSession = {
      ...baseSession,
      challengeUsedAt: new Date('2026-10-18T12:00:00.000Z'),
      verifiedAt: new Date('2026-10-18T12:00:00.000Z'),
      deliveryStatus: 'ready',
    };
    mocks.findFirst
      .mockResolvedValueOnce(baseSession)
      .mockResolvedValueOnce(baseSession)
      .mockResolvedValueOnce(verifiedSession)
      .mockResolvedValueOnce(verifiedSession);

    const scannerPreview = await previewConfirmation(
      confirmationRequest(confirmationToken, requestToken, 'https://paidquickapp.com'),
    );
    expect(scannerPreview.status).toBe(200);
    const scannerPreviewBody = await scannerPreview.text();
    expect(scannerPreviewBody).toContain(
      'action="https://www.paidquickapp.com/api/guest-invoice/confirm"',
    );
    expect(scannerPreviewBody).toContain(`name="token" value="${confirmationToken}"`);
    expect(scannerPreviewBody).toContain(`name="request" value="${requestToken}"`);
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.renderGuestInvoicePdf).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();

    const response = await confirmEmail(confirmationPostRequest());
    expect(response.status).toBe(303);
    expect(mocks.renderGuestInvoicePdf).toHaveBeenCalledOnce();
    expect(mocks.sendEmail).toHaveBeenCalledOnce();
    expect(mocks.recordPdfDelivered).toHaveBeenCalledWith(baseSession.id);

    const reused = await previewConfirmation(confirmationRequest());
    expect(reused.status).toBe(409);
    expect(mocks.sendEmail).toHaveBeenCalledOnce();
  });

  it('offers a working resend action for an already-consumed link', async () => {
    const usedSession = {
      ...baseSession,
      challengeUsedAt: new Date('2026-10-18T12:00:00.000Z'),
      verifiedAt: new Date('2026-10-18T12:00:00.000Z'),
      deliveryStatus: 'sent',
    };
    mocks.findFirst.mockResolvedValue(usedSession);

    const used = await previewConfirmation(confirmationRequest());
    expect(used.status).toBe(409);
    const usedBody = await used.text();
    expect(usedBody).toContain('Resend link');
    expect(usedBody).toContain('action="https://www.paidquickapp.com/api/guest-invoice/recover"');
    expect(usedBody).toContain(`name="confirmation" value="${confirmationToken}"`);

    mocks.update.mockResolvedValue(usedSession);
    mocks.findUnique.mockResolvedValue(usedSession);
    const resent = await recoverEmail(recoveryConfirmationRequest(confirmationToken));

    expect(resent.status).toBe(200);
    await expect(resent.text()).resolves.toContain('A new confirmation link is on its way');
    expect(mocks.confirmationEmail).toHaveBeenCalledOnce();
    expect(mocks.renderGuestInvoicePdf).not.toHaveBeenCalled();
  });

  it('rejects an expired confirmation before attempting PDF delivery', async () => {
    mocks.findFirst.mockResolvedValue({
      ...baseSession,
      challengeExpiresAt: new Date('2026-10-18T11:00:00.000Z'),
    });

    const response = await previewConfirmation(
      confirmationRequest(confirmationToken, requestToken),
    );
    const body = await response.text();

    expect(response.status).toBe(410);
    expect(body).toContain('Confirmation link expired');
    expect(body).toContain('Resend link');
    expect(body).toContain(`name="request" value="${requestToken}"`);
    expect(mocks.renderGuestInvoicePdf).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it('shows explicit recovery for an invalid confirmation token', async () => {
    mocks.findFirst.mockResolvedValue(null);

    const response = await previewConfirmation(
      confirmationRequest('invalid-confirmation-token-123456789012345678', requestToken),
    );
    const body = await response.text();

    expect(response.status).toBe(404);
    expect(body).toContain('Confirmation link invalid');
    expect(body).toContain('Resend link');
    expect(body).toContain(`name="request" value="${requestToken}"`);
    expect(mocks.renderGuestInvoicePdf).not.toHaveBeenCalled();
  });

  it('explains a duplicate confirmation POST and offers the recoverable request link', async () => {
    mocks.findFirst.mockResolvedValue(baseSession);
    mocks.updateMany.mockResolvedValueOnce({ count: 0 });

    const response = await confirmEmail(confirmationPostRequest(confirmationToken, requestToken));
    const body = await response.text();

    expect(response.status).toBe(409);
    expect(body).toContain('This confirmation link has already been used.');
    expect(body).toContain('Resend link');
    expect(body).toContain(`name="request" value="${requestToken}"`);
    expect(mocks.renderGuestInvoicePdf).not.toHaveBeenCalled();
  });

  it('shows the monthly limit and its monthly signup destination after confirmation', async () => {
    const verifiedSession = {
      ...baseSession,
      challengeUsedAt: new Date('2026-10-18T12:00:00.000Z'),
      verifiedAt: new Date('2026-10-18T12:00:00.000Z'),
      deliveryStatus: 'ready',
    };
    mocks.findFirst.mockResolvedValueOnce(baseSession).mockResolvedValue(verifiedSession);
    mocks.reserveInvoicePdfUsage.mockRejectedValueOnce(new InvoicePdfUsageLimitError());

    const response = await confirmEmail(confirmationPostRequest());
    const body = await response.text();

    expect(response.status).toBe(429);
    expect(body).toContain(FREE_INVOICE_LIMIT_MESSAGE.replaceAll("'", '&#39;'));
    expect(body).toContain('href="/signup?plan=monthly"');
    expect(body).not.toContain('Resend link');
  });

  it('returns a clear recoverable page when confirmation storage fails', async () => {
    mocks.findFirst.mockRejectedValueOnce(new Error('synthetic database failure'));

    const response = await previewConfirmation(
      confirmationRequest(confirmationToken, requestToken),
    );
    const body = await response.text();

    expect(response.status).toBe(503);
    expect(body).toContain('The confirmation could not be completed right now.');
    expect(body).toContain('Resend link');
    expect(body).toContain(`name="request" value="${requestToken}"`);
  });

  it('keeps a failed delivery retryable without exposing a PDF', async () => {
    const failedSession = {
      ...baseSession,
      challengeUsedAt: new Date('2026-10-18T12:00:00.000Z'),
      verifiedAt: new Date('2026-10-18T12:00:00.000Z'),
      deliveryStatus: 'ready',
    };
    mocks.findFirst.mockResolvedValue(failedSession);
    mocks.sendEmail.mockRejectedValueOnce(new Error('provider rejected'));

    const failed = await deliverGuestInvoicePdf(confirmationToken);
    expect(failed).toMatchObject({ ok: false, status: 502 });
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { deliveryStatus: 'failed', lastError: 'delivery_failed' } }),
    );

    const retried = await deliverGuestInvoicePdf(confirmationToken);
    expect(retried).toMatchObject({ ok: true, email: failedSession.email });
    expect(mocks.sendEmail).toHaveBeenCalledTimes(2);
  });

  it('counts a successful recipient delivery once and leaves failed delivery attempts uncounted', async () => {
    const session = {
      ...baseSession,
      challengeUsedAt: new Date('2026-10-18T12:00:00.000Z'),
      verifiedAt: new Date('2026-10-18T12:00:00.000Z'),
      deliveryStatus: 'ready',
    };
    mocks.findFirst.mockResolvedValue(session);

    const before = await mocks.getInvoicePdfUsage();
    expect(before).toMatchObject({ used: 0, remaining: 3 });
    await submitEmail(
      jsonRequest('/api/guest-invoice/challenge', {
        email: baseSession.email,
        documentSpec,
        fileName: baseSession.fileName,
        marketingOptIn: false,
      }),
    );
    await expect(mocks.getInvoicePdfUsage()).resolves.toMatchObject({ used: 0, remaining: 3 });

    const delivered = await deliverGuestInvoicePdf(confirmationToken);
    expect(delivered).toMatchObject({ ok: true, email: session.email });
    expect(mocks.completeInvoicePdfUsage).toHaveBeenCalledOnce();
    await expect(mocks.getInvoicePdfUsage()).resolves.toMatchObject({ used: 1, remaining: 2 });

    const failedSession = { ...session, id: 'request-failed', deliveryStatus: 'ready' };
    mocks.findFirst.mockResolvedValue(failedSession);
    mocks.sendEmail.mockRejectedValueOnce(new Error('synthetic provider failure'));
    const failed = await deliverGuestInvoicePdf(confirmationToken);

    expect(failed).toMatchObject({ ok: false, status: 502 });
    expect(mocks.completeInvoicePdfUsage).toHaveBeenCalledOnce();
    await expect(mocks.getInvoicePdfUsage()).resolves.toMatchObject({ used: 1, remaining: 2 });
  });

  it('resends the delivery email for a previously completed request without consuming another PDF', async () => {
    const session = {
      ...baseSession,
      challengeUsedAt: new Date('2026-10-18T12:00:00.000Z'),
      verifiedAt: new Date('2026-10-18T12:00:00.000Z'),
      deliveryStatus: 'ready',
    };
    mocks.findFirst.mockResolvedValue(session);
    mocks.reserveInvoicePdfUsage.mockResolvedValue({
      status: 'already_completed',
      reservationId: 'reservation-1',
      periodKey: '2026-10',
    });

    const result = await deliverGuestInvoicePdf(confirmationToken);

    expect(result).toMatchObject({ ok: true, email: session.email });
    expect(mocks.sendEmail).toHaveBeenCalledOnce();
    expect(mocks.renderGuestInvoicePdf).toHaveBeenCalledOnce();
    expect(mocks.completeInvoicePdfUsage).not.toHaveBeenCalled();
  });
});
