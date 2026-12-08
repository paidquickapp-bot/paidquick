import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getVisitorIdFromHeaders, recordProductEvent, sendEmail } = vi.hoisted(() => ({
  getVisitorIdFromHeaders: vi.fn(() => undefined),
  recordProductEvent: vi.fn(),
  sendEmail: vi.fn(),
}));
vi.mock('server-only', () => ({}));
// The signup hook also records consent, referrals and analytics; none of that may reach a real
// database here. Every model method resolves to null, so those side effects stay fail-open.
vi.mock('@/lib/db', () => {
  const model = new Proxy({}, { get: () => vi.fn(async () => null) });
  return { prisma: new Proxy({}, { get: () => model }) };
});
vi.mock('@/lib/email/send', () => ({ sendEmail }));
vi.mock('@/lib/business/product-events', () => ({
  getCampaignAttributionFromHeaders: () => undefined,
  getVisitorIdFromHeaders,
  recordProductEvent,
}));

import { authConfig } from '@/lib/auth-config';
import { PASSWORD_RESET_PUBLIC_MESSAGE } from '@/lib/password-reset';

const user = {
  id: 'user-1',
  name: 'Ada',
  email: 'ada@example.test',
  emailVerified: false,
  image: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('PaidQuick auth email configuration', () => {
  beforeEach(() => {
    sendEmail.mockReset();
    sendEmail.mockResolvedValue({ id: 'email-1' });
    recordProductEvent.mockReset();
    recordProductEvent.mockResolvedValue({ created: true });
  });

  it('sends a welcome message without blocking account creation when delivery fails', async () => {
    sendEmail.mockRejectedValueOnce(new Error('proxy unavailable'));

    await expect(
      authConfig.databaseHooks?.user?.create?.after?.(user, null),
    ).resolves.toBeUndefined();
    expect(recordProductEvent).toHaveBeenCalledWith({ event: 'signup' }, user.id);
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: user.email, subject: 'Welcome to PaidQuick!' }),
    );
  });

  it('records one signup event from the successful post-create hook', async () => {
    const afterCreate = authConfig.databaseHooks?.user?.create?.after;

    expect(afterCreate).toBeTypeOf('function');
    await afterCreate?.(user, null);

    expect(recordProductEvent).toHaveBeenCalledOnce();
    expect(recordProductEvent).toHaveBeenCalledWith({ event: 'signup' }, user.id);
  });

  it('keeps successful account creation fail-open when signup persistence fails', async () => {
    recordProductEvent.mockRejectedValueOnce(new Error('event write failed'));

    await expect(
      authConfig.databaseHooks?.user?.create?.after?.(user, null),
    ).resolves.toBeUndefined();
    expect(recordProductEvent).toHaveBeenCalledWith({ event: 'signup' }, user.id);
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: user.email, subject: 'Welcome to PaidQuick!' }),
    );
  });

  it('does not register signup telemetry before account creation succeeds', () => {
    expect(authConfig.databaseHooks?.user?.create?.before).toBeUndefined();
    expect(recordProductEvent).not.toHaveBeenCalled();
  });

  it('uses the verification message for signup and resend and surfaces delivery failure', async () => {
    await authConfig.emailVerification?.sendVerificationEmail?.({
      user,
      token: 'token-1',
      url: 'https://paidquickapp.com/api/auth/verify?token=token-1',
    });
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: user.email,
        subject: 'Verify your PaidQuick email',
        text: expect.stringContaining(
          'Verify email address: https://www.paidquickapp.com/api/auth/verify?token=token-1',
        ),
      }),
    );

    sendEmail.mockResolvedValueOnce({ id: '' });
    await expect(
      authConfig.emailVerification?.sendVerificationEmail?.({
        user,
        token: 'token-2',
        url: 'https://paidquickapp.com/api/auth/verify?token=token-2',
      }),
    ).rejects.toThrow('Verification email was not delivered.');
  });

  it('configures a one-hour, session-revoking reset flow with explicit throttling', async () => {
    expect(PASSWORD_RESET_PUBLIC_MESSAGE).toBe('If that email exists, we sent a link');
    expect(authConfig.emailAndPassword?.resetPasswordTokenExpiresIn).toBe(3600);
    expect(authConfig.emailAndPassword?.revokeSessionsOnPasswordReset).toBe(true);
    expect(authConfig.rateLimit).toMatchObject({
      enabled: true,
      customRules: { '/request-password-reset': { window: 60, max: 3 } },
    });

    await authConfig.emailAndPassword?.sendResetPassword?.(
      {
        user,
        token: 'opaque-token',
        url: 'https://paidquickapp.com/api/auth/reset-password/opaque-token?callbackURL=%2Freset-password',
      },
      undefined,
    );
    expect(sendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: user.email,
        subject: 'Reset your PaidQuick password',
        text: expect.stringContaining(
          'Reset your PaidQuick password: https://www.paidquickapp.com/reset-password?token=opaque-token',
        ),
      }),
    );

    sendEmail.mockRejectedValueOnce(new Error('proxy unavailable'));
    await expect(
      authConfig.emailAndPassword?.sendResetPassword?.(
        {
          user,
          token: 'opaque-token',
          url: 'https://paidquickapp.com/api/auth/reset-password/opaque-token?callbackURL=%2Freset-password',
        },
        undefined,
      ),
    ).resolves.toBeUndefined();
  });

  it('does not send a message when Better Auth returns a malformed reset URL', async () => {
    await expect(
      authConfig.emailAndPassword?.sendResetPassword?.(
        {
          user,
          token: 'opaque-token',
          url: 'https://paidquickapp.com/api/auth/reset-password/opaque-token?callbackURL=%2Flander',
        },
        undefined,
      ),
    ).rejects.toThrow('malformed password reset URL');
    expect(sendEmail).not.toHaveBeenCalled();
  });
});
