// @polsia:user-owned — single-use anonymous invoice PDF confirmation link.
import 'server-only';

import { canonicalUrl } from '@/lib/business/canonical-url';
import { guestInvoiceConfirmationPage } from '@/lib/business/guest-invoice-confirmation-page';
import { sendGuestInvoiceOwnerAlert } from '@/lib/business/guest-invoice-owner-alert';
import { deliverGuestInvoicePdf } from '@/lib/business/guest-invoice-pdf-delivery';
import {
  hashGuestSecret,
  verifyGuestConfirmation,
} from '@/lib/business/guest-invoice-verification';
import { recordInvoiceEmailVerifiedEvent } from '@/lib/business/product-events';
import { FREE_INVOICE_LIMIT_MESSAGE } from '@/lib/contracts/invoice-usage';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

type GuestInvoiceSession = NonNullable<
  Awaited<ReturnType<typeof prisma.guestInvoiceSession.findFirst>>
>;

type ConfirmationContext = {
  session: GuestInvoiceSession;
  token: string;
  recoveryToken: string | undefined;
};

function formValue(form: FormData | null, name: string): string | undefined {
  const value = form?.get(name);
  return typeof value === 'string' ? value.trim() || undefined : undefined;
}

function confirmationUnavailablePage(
  recoveryToken?: string,
  recoveryConfirmationToken?: string,
): Response {
  const hasRecovery = Boolean(recoveryToken || recoveryConfirmationToken);
  return guestInvoiceConfirmationPage({
    title: 'We could not verify this confirmation link',
    message: hasRecovery
      ? 'The confirmation could not be completed right now. Use Resend link to get a fresh confirmation email.'
      : 'The confirmation could not be completed right now. Start a new PDF request from the invoice maker.',
    status: 503,
    recoveryToken,
    recoveryConfirmationToken,
  });
}

async function confirmationContext(
  token: string | undefined,
  recoveryToken: string | undefined,
): Promise<ConfirmationContext | Response> {
  if (!token) {
    return guestInvoiceConfirmationPage({
      title: 'Confirmation link invalid',
      message: 'This invoice confirmation link is missing its token.',
      status: 400,
      recoveryToken,
    });
  }

  const session = await prisma.guestInvoiceSession.findFirst({
    where: { challengeHash: hashGuestSecret(token) },
  });
  if (!session) {
    return guestInvoiceConfirmationPage({
      title: 'Confirmation link invalid',
      message:
        'This invoice confirmation link is no longer valid. Use the recovery action below to receive a fresh link without recreating your invoice.',
      status: 404,
      recoveryToken,
    });
  }

  const verification = verifyGuestConfirmation({
    expectedHash: session.challengeHash,
    actualToken: token,
    expiresAt: session.challengeExpiresAt,
    usedAt: session.challengeUsedAt,
  });
  if (!verification.ok) {
    return guestInvoiceConfirmationPage({
      title:
        verification.reason === 'expired'
          ? 'Confirmation link expired'
          : 'Confirmation link already used',
      message:
        verification.reason === 'expired'
          ? 'Use the recovery action below to receive a fresh link without recreating your invoice.'
          : 'This confirmation link has already been used. Use the recovery action below if you still need the PDF.',
      status: verification.reason === 'expired' ? 410 : 409,
      recoveryToken,
      recoveryConfirmationToken: recoveryToken ? undefined : token,
    });
  }

  return { session, token, recoveryToken };
}

async function confirmInvoice(context: ConfirmationContext): Promise<Response> {
  const { session, token, recoveryToken } = context;

  const now = new Date();
  const claimed = await prisma.guestInvoiceSession.updateMany({
    where: { id: session.id, challengeHash: session.challengeHash, challengeUsedAt: null },
    data: { challengeUsedAt: now, verifiedAt: now, deliveryStatus: 'ready', lastError: null },
  });
  if (claimed.count !== 1) {
    return guestInvoiceConfirmationPage({
      title: 'Confirmation link already used',
      message:
        'This confirmation link has already been used. Use the recovery action below if you still need the PDF.',
      status: 409,
      recoveryToken,
      recoveryConfirmationToken: recoveryToken ? undefined : token,
    });
  }

  const visitorId = session.visitorId ?? undefined;
  if (visitorId) {
    await recordInvoiceEmailVerifiedEvent(session.id, visitorId).catch(() => undefined);
  } else {
    await recordInvoiceEmailVerifiedEvent(session.id).catch(() => undefined);
  }
  await sendGuestInvoiceOwnerAlert(session.id).catch(() => undefined);
  const delivery = await deliverGuestInvoicePdf(token);
  if (!delivery.ok) {
    return guestInvoiceConfirmationPage({
      title:
        delivery.error === FREE_INVOICE_LIMIT_MESSAGE
          ? 'Monthly free PDF limit reached'
          : 'PDF delivery needs a retry',
      message: delivery.error,
      status: delivery.status,
      recoveryToken,
      recoveryConfirmationToken: recoveryToken ? undefined : token,
      proTrialLink: delivery.error === FREE_INVOICE_LIMIT_MESSAGE,
    });
  }

  const browserEventId = hashGuestSecret(token).slice(0, 24);
  const query = new URLSearchParams({
    tiktok_events: 'EmailVerification,InvoiceEmailSent',
    tiktok_event_id: browserEventId,
    meta_events: 'CompleteRegistration',
    meta_event_id: browserEventId,
  });
  return Response.redirect(canonicalUrl(`invoice/confirmation?${query.toString()}`), 303);
}

/** GET only displays a confirmation form; mail scanners cannot consume the token. */
export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const token = searchParams.get('token')?.trim();
  const recoveryToken = searchParams.get('request')?.trim();
  try {
    const context = await confirmationContext(token, recoveryToken);
    if (context instanceof Response) return context;

    return guestInvoiceConfirmationPage({
      title: 'Confirm your email',
      message: 'Click the button below to confirm your email and receive your invoice PDF.',
      status: 200,
      confirmationToken: context.token,
      confirmationRequestToken: context.recoveryToken,
    });
  } catch {
    return confirmationUnavailablePage(recoveryToken, token);
  }
}

/** POST performs the deliberate confirmation and then sends the verified PDF email. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const token = formValue(form, 'token');
  const recoveryToken = formValue(form, 'request');
  try {
    const context = await confirmationContext(token, recoveryToken);
    if (context instanceof Response) return context;
    return await confirmInvoice(context);
  } catch {
    return confirmationUnavailablePage(recoveryToken, token);
  }
}
