import { describe, expect, it } from 'vitest';
import {
  createGuestConfirmation,
  GUEST_CONFIRMATION_TTL_MS,
  hashGuestSecret,
  verifyGuestConfirmation,
} from '@/lib/business/guest-invoice-verification';
import { guestInvoiceEmailSchema } from '@/lib/contracts/guest-invoice';

describe('guest invoice verification', () => {
  const now = new Date('2026-10-18T12:00:00.000Z');

  it('accepts exactly one valid email and rejects empty or invalid values', () => {
    expect(guestInvoiceEmailSchema.safeParse('person@example.com').success).toBe(true);
    expect(guestInvoiceEmailSchema.safeParse('').success).toBe(false);
    expect(guestInvoiceEmailSchema.safeParse('person@example').success).toBe(false);
  });

  it('rejects an expired confirmation link', () => {
    const confirmation = createGuestConfirmation(now, 'confirmation-token');
    expect(GUEST_CONFIRMATION_TTL_MS).toBe(24 * 60 * 60 * 1000);
    expect(confirmation.expiresAt.getTime() - now.getTime()).toBe(GUEST_CONFIRMATION_TTL_MS);
    const result = verifyGuestConfirmation({
      expectedHash: confirmation.hash,
      actualToken: confirmation.token,
      expiresAt: confirmation.expiresAt,
      usedAt: null,
      now: new Date(now.getTime() + GUEST_CONFIRMATION_TTL_MS),
    });
    expect(result).toEqual({ ok: false, reason: 'expired' });
  });

  it('allows a confirmation link once and rejects reuse or an incorrect token', () => {
    const confirmation = createGuestConfirmation(now, 'confirmation-token');
    expect(
      verifyGuestConfirmation({
        expectedHash: confirmation.hash,
        actualToken: 'wrong-token',
        expiresAt: confirmation.expiresAt,
        usedAt: null,
        now,
      }),
    ).toEqual({ ok: false, reason: 'invalid' });
    expect(
      verifyGuestConfirmation({
        expectedHash: confirmation.hash,
        actualToken: confirmation.token,
        expiresAt: confirmation.expiresAt,
        usedAt: null,
        now,
      }),
    ).toEqual({ ok: true });
    expect(
      verifyGuestConfirmation({
        expectedHash: confirmation.hash,
        actualToken: confirmation.token,
        expiresAt: confirmation.expiresAt,
        usedAt: now,
        now,
      }),
    ).toEqual({ ok: false, reason: 'used' });
  });

  it('makes a resend replace the prior confirmation secret', () => {
    const first = createGuestConfirmation(now, 'first-token');
    const resent = createGuestConfirmation(new Date(now.getTime() + 1000), 'second-token');
    expect(resent.hash).not.toBe(first.hash);
    expect(hashGuestSecret(first.token)).toBe(first.hash);
    expect(hashGuestSecret(resent.token)).toBe(resent.hash);
  });
});
