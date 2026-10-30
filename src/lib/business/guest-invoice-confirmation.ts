// @polsia:user-owned — resend and recovery workflow for anonymous invoice confirmation links.
import 'server-only';

import { randomBytes } from 'node:crypto';
import { canonicalUrl } from '@/lib/business/canonical-url';
import { guestInvoiceConfirmationEmail } from '@/lib/business/guest-invoice-email';
import {
  createGuestConfirmation,
  hashGuestSecret,
  maskGuestEmail,
  normalizeGuestEmail,
} from '@/lib/business/guest-invoice-verification';
import { getInvoicePdfUsage, invoiceUsageIdentityForEmail } from '@/lib/business/invoice-pdf-usage';
import { recordInvoiceEmailSubmittedEvent } from '@/lib/business/product-events';
import { FREE_INVOICE_LIMIT_MESSAGE } from '@/lib/contracts/invoice-usage';
import { prisma } from '@/lib/db';
import { isEmailDeliveryAccepted, sendLoggedEmail } from '@/lib/email/delivery';

export type GuestInvoiceConfirmationIssueResult =
  | {
      ok: true;
      token: string;
      emailMasked: string;
      expiresAt: string;
      sessionId: string;
    }
  | {
      ok: false;
      status: number;
      error: string;
      token?: string;
      expiresAt?: string;
    };

export function guestInvoiceConfirmationUrl(
  confirmationToken: string,
  requestToken: string,
): string {
  const query = new URLSearchParams({ token: confirmationToken, request: requestToken });
  return canonicalUrl(`api/guest-invoice/confirm?${query.toString()}`);
}

/** Reissue the newest confirmation link from the stored guest invoice request. */
export async function resendGuestInvoiceConfirmation(input: {
  accessToken: string;
  expectedEmail?: string;
  marketingOptIn?: boolean;
}): Promise<GuestInvoiceConfirmationIssueResult> {
  const accessTokenHash = hashGuestSecret(input.accessToken);
  const existing = await prisma.guestInvoiceSession.findUnique({
    where: { accessTokenHash },
  });

  if (!existing) {
    return { ok: false, status: 404, error: 'This invoice PDF request is no longer available.' };
  }
  if (input.expectedEmail && normalizeGuestEmail(input.expectedEmail) !== existing.email) {
    return { ok: false, status: 400, error: 'Use the same email address for this PDF request.' };
  }
  const guestIdentity = await prisma.guestInvoiceIdentity.upsert({
    where: { email: existing.email },
    create: { email: existing.email },
    update: {},
    select: { id: true },
  });
  const usage = await getInvoicePdfUsage({
    identityKey: invoiceUsageIdentityForEmail(existing.email),
  });
  if (usage.remaining === 0) {
    return {
      ok: false,
      status: 429,
      error: FREE_INVOICE_LIMIT_MESSAGE,
    };
  }

  const confirmation = createGuestConfirmation();
  const previousChallenge = {
    challengeHash: existing.challengeHash,
    challengeExpiresAt: existing.challengeExpiresAt,
    challengeUsedAt: existing.challengeUsedAt,
    challengeDeliveryStatus: existing.challengeDeliveryStatus,
    deliveryStatus: existing.deliveryStatus,
    verifiedAt: existing.verifiedAt,
    usageCountedAt: existing.usageCountedAt,
    lastError: existing.lastError,
    resendCount: existing.resendCount,
    marketingOptIn: existing.marketingOptIn,
    marketingOptedInAt: existing.marketingOptedInAt,
  };
  const session = await prisma.guestInvoiceSession.update({
    where: { id: existing.id },
    data: {
      guestIdentityId: existing.guestIdentityId ?? guestIdentity.id,
      challengeHash: confirmation.hash,
      challengeExpiresAt: confirmation.expiresAt,
      challengeUsedAt: null,
      verifiedAt: null,
      challengeDeliveryStatus: 'pending',
      deliveryStatus: 'locked',
      ...(input.marketingOptIn && !existing.marketingOptedOutAt
        ? {
            marketingOptIn: true,
            marketingOptedInAt: existing.marketingOptedInAt ?? new Date(),
          }
        : {}),
      lastError: null,
      resendCount: { increment: 1 },
    },
  });

  try {
    const result = await sendLoggedEmail({
      to: session.email,
      ...guestInvoiceConfirmationEmail(
        guestInvoiceConfirmationUrl(confirmation.token, input.accessToken),
      ),
    });
    if (!isEmailDeliveryAccepted(result))
      throw new Error('The confirmation email was not accepted.');
    const visitorId = session.visitorId ?? undefined;
    if (visitorId) {
      await recordInvoiceEmailSubmittedEvent(session.id, visitorId).catch(() => undefined);
    } else {
      await recordInvoiceEmailSubmittedEvent(session.id).catch(() => undefined);
    }
  } catch {
    await prisma.guestInvoiceSession
      .updateMany({
        where: { id: session.id, challengeHash: confirmation.hash },
        data: previousChallenge,
      })
      .catch(() => undefined);
    return {
      ok: false,
      status: 502,
      error: 'We could not send a new confirmation link. No changes were made. Try again.',
      token: input.accessToken,
      expiresAt: confirmation.expiresAt.toISOString(),
    };
  }

  await prisma.guestInvoiceSession.update({
    where: { id: session.id },
    data: { challengeDeliveryStatus: 'sent' },
  });

  return {
    ok: true,
    token: input.accessToken,
    emailMasked: maskGuestEmail(session.email),
    expiresAt: confirmation.expiresAt.toISOString(),
    sessionId: session.id,
  };
}

/** Recover an expired, still-current challenge that predates the request-token URL parameter. */
export async function resendGuestInvoiceConfirmationByChallengeToken(
  challengeToken: string,
): Promise<GuestInvoiceConfirmationIssueResult> {
  const session = await prisma.guestInvoiceSession.findFirst({
    where: { challengeHash: hashGuestSecret(challengeToken) },
  });
  if (!session) {
    return { ok: false, status: 404, error: 'This invoice PDF request is no longer available.' };
  }

  const accessToken = randomBytes(32).toString('base64url');
  await prisma.guestInvoiceSession.update({
    where: { id: session.id },
    data: { accessTokenHash: hashGuestSecret(accessToken) },
  });
  const result = await resendGuestInvoiceConfirmation({ accessToken });
  if (!result.ok) {
    await prisma.guestInvoiceSession
      .update({
        where: { id: session.id },
        data: { accessTokenHash: session.accessTokenHash },
      })
      .catch(() => undefined);
  }
  return result;
}
