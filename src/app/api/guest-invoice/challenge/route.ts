// @polsia:user-owned — anonymous invoice PDF confirmation-link API.
import 'server-only';

import { randomBytes } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import {
  guestInvoiceConfirmationUrl,
  resendGuestInvoiceConfirmation,
} from '@/lib/business/guest-invoice-confirmation';
import { guestInvoiceConfirmationEmail } from '@/lib/business/guest-invoice-email';
import {
  GuestInvoicePdfContentError,
  validateGuestInvoicePdfContent,
} from '@/lib/business/guest-invoice-pdf';
import {
  createGuestConfirmation,
  hashGuestSecret,
  maskGuestEmail,
  normalizeGuestEmail,
} from '@/lib/business/guest-invoice-verification';
import { applyInvoiceAttribution } from '@/lib/business/invoice-attribution';
import { getInvoicePdfUsage, invoiceUsageIdentityForEmail } from '@/lib/business/invoice-pdf-usage';
import { recordInvoiceEmailSubmittedEvent } from '@/lib/business/product-events';
import {
  guestInvoiceChallengeRequestSchema,
  guestInvoiceChallengeResponseSchema,
} from '@/lib/contracts/guest-invoice';
import { FREE_INVOICE_LIMIT_MESSAGE } from '@/lib/contracts/invoice-usage';
import { prisma } from '@/lib/db';
import { isEmailDeliveryAccepted, sendLoggedEmail } from '@/lib/email/delivery';

export const dynamic = 'force-dynamic';

type GuestInvoiceSession = NonNullable<
  Awaited<ReturnType<typeof prisma.guestInvoiceSession.findUnique>>
>;

const PENDING_SEND_RECOVERY_MS = 60_000;

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (typeof value === 'object' && value !== null) {
    const fields = Object.entries(value).sort(([left], [right]) => left.localeCompare(right));
    return `{${fields.map(([key, entry]) => `${JSON.stringify(key)}:${stableJson(entry)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'undefined';
}

function challengeResponse(
  token: string,
  email: string,
  expiresAt: Date,
  status: number,
): NextResponse {
  return NextResponse.json(
    guestInvoiceChallengeResponseSchema.parse({
      status: 'awaiting_verification',
      token,
      emailMasked: maskGuestEmail(email),
      expiresAt: expiresAt.toISOString(),
    }),
    { status },
  );
}

async function existingRequestResponse(input: {
  session: GuestInvoiceSession;
  accessToken: string;
  email: string;
  documentSpec: Prisma.InputJsonValue;
  fileName: string;
  marketingOptIn: boolean;
}): Promise<NextResponse> {
  const { session, accessToken, email, documentSpec, fileName, marketingOptIn } = input;
  if (
    session.email !== email ||
    session.fileName !== fileName ||
    stableJson(session.documentSpec) !== stableJson(documentSpec)
  ) {
    return NextResponse.json(
      {
        error:
          'This confirmation request is tied to different invoice details. Start a new request.',
      },
      { status: 409 },
    );
  }

  if (session.challengeUsedAt || session.deliveryStatus !== 'locked') {
    return NextResponse.json(
      { error: 'This invoice request was already confirmed. Check your email for the PDF.' },
      { status: 409 },
    );
  }

  if (
    session.challengeDeliveryStatus === 'sent' &&
    session.challengeExpiresAt.getTime() > Date.now()
  ) {
    return challengeResponse(accessToken, session.email, session.challengeExpiresAt, 200);
  }

  if (
    session.challengeDeliveryStatus === 'pending' &&
    Date.now() - session.updatedAt.getTime() < PENDING_SEND_RECOVERY_MS
  ) {
    return NextResponse.json(
      {
        error:
          'A confirmation email is already being sent for this invoice. Check your inbox shortly, then retry if it does not arrive.',
      },
      { status: 409 },
    );
  }

  const result = await resendGuestInvoiceConfirmation({
    accessToken,
    expectedEmail: email,
    marketingOptIn,
  });
  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error,
        ...(result.token ? { token: result.token } : {}),
        ...(result.expiresAt ? { expiresAt: result.expiresAt } : {}),
      },
      { status: result.status },
    );
  }
  return challengeResponse(result.token, email, new Date(result.expiresAt), 200);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  const parsed = guestInvoiceChallengeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Enter a valid email address.' },
      { status: 400 },
    );
  }

  try {
    validateGuestInvoicePdfContent(parsed.data.documentSpec);
  } catch (error) {
    if (error instanceof GuestInvoicePdfContentError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }

  const email = normalizeGuestEmail(parsed.data.email);
  const fileName = parsed.data.fileName ?? 'paidquick-invoice.pdf';

  if (parsed.data.token) {
    const result = await resendGuestInvoiceConfirmation({
      accessToken: parsed.data.token,
      expectedEmail: email,
      marketingOptIn: parsed.data.marketingOptIn,
    });
    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          ...(result.token ? { token: result.token } : {}),
          ...(result.expiresAt ? { expiresAt: result.expiresAt } : {}),
        },
        { status: result.status },
      );
    }
    return NextResponse.json(
      guestInvoiceChallengeResponseSchema.parse({
        status: 'awaiting_verification',
        token: result.token,
        emailMasked: result.emailMasked,
        expiresAt: result.expiresAt,
      }),
      { status: 201 },
    );
  }

  const accessToken = parsed.data.requestToken ?? randomBytes(32).toString('base64url');
  const accessTokenHash = hashGuestSecret(accessToken);
  const documentSpec = applyInvoiceAttribution(
    parsed.data.documentSpec,
    false,
  ) as Prisma.InputJsonValue;

  if (parsed.data.requestToken) {
    const existing = await prisma.guestInvoiceSession.findUnique({
      where: { accessTokenHash },
    });
    if (existing) {
      return existingRequestResponse({
        session: existing,
        accessToken,
        email,
        documentSpec,
        fileName,
        marketingOptIn: parsed.data.marketingOptIn,
      });
    }
  }

  const usage = await getInvoicePdfUsage({ identityKey: invoiceUsageIdentityForEmail(email) });
  if (usage.remaining === 0) {
    return NextResponse.json(
      {
        error: FREE_INVOICE_LIMIT_MESSAGE,
        code: 'free_invoice_limit_reached',
        usage,
      },
      { status: 429 },
    );
  }
  const confirmation = createGuestConfirmation();
  const guestIdentity = await prisma.guestInvoiceIdentity.upsert({
    where: { email },
    create: { email },
    update: {},
    select: { id: true },
  });
  let session: Awaited<ReturnType<typeof prisma.guestInvoiceSession.create>>;
  try {
    session = await prisma.guestInvoiceSession.create({
      data: {
        accessTokenHash,
        guestIdentityId: guestIdentity.id,
        visitorId: parsed.data.visitorId,
        email,
        documentSpec,
        fileName,
        challengeHash: confirmation.hash,
        challengeExpiresAt: confirmation.expiresAt,
        marketingOptIn: parsed.data.marketingOptIn,
        marketingOptedInAt: parsed.data.marketingOptIn ? new Date() : null,
      },
    });
  } catch (error) {
    if (!parsed.data.requestToken || !isUniqueConstraintError(error)) throw error;
    const existing = await prisma.guestInvoiceSession.findUnique({ where: { accessTokenHash } });
    if (!existing) throw error;
    return existingRequestResponse({
      session: existing,
      accessToken,
      email,
      documentSpec,
      fileName,
      marketingOptIn: parsed.data.marketingOptIn,
    });
  }

  try {
    const result = await sendLoggedEmail({
      to: session.email,
      ...guestInvoiceConfirmationEmail(
        guestInvoiceConfirmationUrl(confirmation.token, accessToken),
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
    await prisma.guestInvoiceSession.update({
      where: { id: session.id },
      data: { challengeDeliveryStatus: 'failed', lastError: 'challenge_email_failed' },
    });
    return NextResponse.json(
      {
        error: 'We could not send the confirmation email. Try again.',
        token: accessToken,
        expiresAt: confirmation.expiresAt.toISOString(),
      },
      { status: 502 },
    );
  }

  await prisma.guestInvoiceSession.update({
    where: { id: session.id },
    data: { challengeDeliveryStatus: 'sent' },
  });

  return challengeResponse(accessToken, session.email, confirmation.expiresAt, 201);
}
