// @polsia:user-owned — signed one-click unsubscribe links for account (sign-up checkbox) consent.
import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';

/** Read lazily so importing this module never triggers full env validation (keeps tests isolated). */
function authSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret) throw new Error('BETTER_AUTH_SECRET is not set.');
  return secret;
}

function signature(userId: string, secret: string): string {
  return createHmac('sha256', secret)
    .update(`${userId}:paidquick-account-marketing`)
    .digest('base64url');
}

/** `<userId>.<HMAC>`; never expires, so old emails keep a working unsubscribe link. */
export function accountMarketingUnsubscribeToken(userId: string, secret = authSecret()): string {
  return `${userId}.${signature(userId, secret)}`;
}

/** Returns the user id when the token is genuine, otherwise null. */
export function verifyAccountMarketingUnsubscribeToken(
  token: string,
  secret = authSecret(),
): string | null {
  const separator = token.lastIndexOf('.');
  if (separator <= 0) return null;
  const userId = token.slice(0, separator);
  const given = Buffer.from(token.slice(separator + 1));
  const expected = Buffer.from(signature(userId, secret));
  if (given.length !== expected.length) return null;
  return timingSafeEqual(given, expected) ? userId : null;
}
