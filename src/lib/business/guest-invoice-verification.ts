// @polsia:user-owned — pure helpers for anonymous invoice verification state.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const GUEST_CONFIRMATION_TTL_MS = 24 * 60 * 60 * 1000;

export type GuestConfirmationFailure = 'invalid' | 'expired' | 'used';

export function normalizeGuestEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function maskGuestEmail(email: string): string {
  const [localPart, domain] = normalizeGuestEmail(email).split('@');
  if (!localPart || !domain) return 'your email address';
  const visible = localPart.length <= 2 ? localPart.slice(0, 1) : localPart.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(1, localPart.length - visible.length))}@${domain}`;
}

export function hashGuestSecret(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function createGuestConfirmation(
  now = new Date(),
  token = randomBytes(32).toString('base64url'),
): {
  token: string;
  hash: string;
  expiresAt: Date;
} {
  return {
    token,
    hash: hashGuestSecret(token),
    expiresAt: new Date(now.getTime() + GUEST_CONFIRMATION_TTL_MS),
  };
}

export function verifyGuestConfirmation(input: {
  expectedHash: string;
  actualToken: string;
  expiresAt: Date;
  usedAt: Date | null;
  now?: Date;
}): { ok: true } | { ok: false; reason: GuestConfirmationFailure } {
  if (input.usedAt) return { ok: false, reason: 'used' };
  if (input.expiresAt.getTime() <= (input.now ?? new Date()).getTime()) {
    return { ok: false, reason: 'expired' };
  }

  const expected = Buffer.from(input.expectedHash, 'hex');
  const actual = Buffer.from(hashGuestSecret(input.actualToken), 'hex');
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return { ok: false, reason: 'invalid' };
  }
  return { ok: true };
}
