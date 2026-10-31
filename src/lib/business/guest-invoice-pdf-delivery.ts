// @polsia:user-owned — shared delivery workflow for confirmed guest invoice PDFs.
import 'server-only';

import { canonicalUrl } from '@/lib/business/canonical-url';
import { guestInvoiceDeliveryEmail } from '@/lib/business/guest-invoice-email';
import { guestInvoiceEmailLanguage } from '@/lib/business/guest-invoice-language';
import { sendGuestInvoiceOwnerAlert } from '@/lib/business/guest-invoice-owner-alert';
import { hashGuestSecret } from '@/lib/business/guest-invoice-verification';
import {
  completeInvoicePdfUsage,
  InvoicePdfUsageInProgressError,
  InvoicePdfUsageLimitError,
  invoiceUsageIdentityForEmail,
  releaseInvoicePdfUsage,
  reserveInvoicePdfUsage,
} from '@/lib/business/invoice-pdf-usage';
import { recordInvoicePdfDeliveredEvent } from '@/lib/business/product-events';
import { FREE_INVOICE_LIMIT_MESSAGE } from '@/lib/contracts/invoice-usage';
import { prisma } from '@/lib/db';
import { isEmailDeliveryAccepted, sendLoggedEmail } from '@/lib/email/delivery';
import { UnsupportedPdfCharacterError } from '@/lib/pdf/client';
import { invoiceDocumentSpecSchema } from '@/lib/pdf/invoice-layout';
import { GuestInvoicePdfContentError, renderGuestInvoicePdf } from './guest-invoice-pdf';
import { applyInvoiceAttribution } from './invoice-attribution';

export type GuestInvoicePdfDeliveryResult =
  | { ok: true; email: string; pdfUrl: string }
  | { ok: false; status: number; error: string; code?: string };

export function guestInvoicePdfUrl(token: string): string {
  return canonicalUrl(`api/guest-invoice/pdf?token=${encodeURIComponent(token)}`);
}

/** Resolve either the browser request token or a consumed confirmation token. */
export async function findGuestInvoiceSessionByToken(token: string) {
  const tokenHash = hashGuestSecret(token);
  return prisma.guestInvoiceSession.findFirst({
    where: {
      OR: [
        { accessTokenHash: tokenHash },
        { challengeHash: tokenHash, challengeUsedAt: { not: null } },
      ],
    },
  });
}

export async function deliverGuestInvoicePdf(
  token: string,
): Promise<GuestInvoicePdfDeliveryResult> {
  const session = await findGuestInvoiceSessionByToken(token);
  if (!session) {
    return { ok: false, status: 404, error: 'This invoice PDF request is no longer available.' };
  }
  if (!session.verifiedAt || !session.challengeUsedAt) {
    return { ok: false, status: 403, error: 'Verify your email before sending the PDF.' };
  }

  await sendGuestInvoiceOwnerAlert(session.id).catch(() => undefined);

  const downloadUrl = guestInvoicePdfUrl(token);
  if (session.deliveryStatus === 'sent') {
    if (session.visitorId) {
      await recordInvoicePdfDeliveredEvent(session.id, session.visitorId).catch(() => undefined);
    } else {
      await recordInvoicePdfDeliveredEvent(session.id).catch(() => undefined);
    }
    return { ok: true, email: session.email, pdfUrl: downloadUrl };
  }

  const claim = await prisma.guestInvoiceSession.updateMany({
    where: { id: session.id, deliveryStatus: { in: ['ready', 'failed'] } },
    data: { deliveryStatus: 'sending', lastError: null },
  });
  if (claim.count !== 1) {
    return {
      ok: false,
      status: 409,
      error: 'The PDF is already being delivered. Try again shortly.',
    };
  }

  let reservationId: string | null = null;
  const document = invoiceDocumentSpecSchema.safeParse(session.documentSpec);
  if (!document.success) {
    await markDeliveryFailed(session.id, 'invalid_document');
    return {
      ok: false,
      status: 422,
      error: 'This invoice could not be generated. Recreate it and try again.',
    };
  }

  try {
    if (!session.usageCountedAt) {
      const reservation = await reserveInvoicePdfUsage({
        identityKey: invoiceUsageIdentityForEmail(session.email),
        guestInvoiceSessionId: session.id,
      });
      if (reservation.status === 'already_completed') {
        const attributedDocument = applyInvoiceAttribution(document.data, false);
        await renderGuestInvoicePdf(attributedDocument);
        const result = await sendLoggedEmail({
          to: session.email,
          ...guestInvoiceDeliveryEmail({
            fileName: session.fileName,
            pdfUrl: downloadUrl,
            language: guestInvoiceEmailLanguage(session.documentSpec),
          }),
        });
        if (!isEmailDeliveryAccepted(result))
          throw new Error('The delivery email was not accepted.');
        await prisma.guestInvoiceSession.update({
          where: { id: session.id },
          data: { deliveryStatus: 'sent', lastError: null },
        });
        if (session.visitorId) {
          await recordInvoicePdfDeliveredEvent(session.id, session.visitorId).catch(
            () => undefined,
          );
        } else {
          await recordInvoicePdfDeliveredEvent(session.id).catch(() => undefined);
        }
        return { ok: true, email: session.email, pdfUrl: downloadUrl };
      }
      reservationId = reservation.reservationId;
    }
    const attributedDocument = applyInvoiceAttribution(document.data, false);
    await renderGuestInvoicePdf(attributedDocument);

    const result = await sendLoggedEmail({
      to: session.email,
      ...guestInvoiceDeliveryEmail({
        fileName: session.fileName,
        pdfUrl: downloadUrl,
        language: guestInvoiceEmailLanguage(session.documentSpec),
      }),
    });
    if (!isEmailDeliveryAccepted(result)) throw new Error('The delivery email was not accepted.');
    if (reservationId) await completeInvoicePdfUsage(reservationId);
    if (session.visitorId) {
      await recordInvoicePdfDeliveredEvent(session.id, session.visitorId).catch(() => undefined);
    } else {
      await recordInvoicePdfDeliveredEvent(session.id).catch(() => undefined);
    }
  } catch (error) {
    if (reservationId) await releaseInvoicePdfUsage(reservationId).catch(() => undefined);
    if (error instanceof InvoicePdfUsageLimitError) {
      await markDeliveryReady(session.id);
      return {
        ok: false,
        status: 429,
        error: FREE_INVOICE_LIMIT_MESSAGE,
        code: 'free_invoice_limit_reached',
      };
    }
    if (error instanceof InvoicePdfUsageInProgressError) {
      await markDeliveryReady(session.id);
      return { ok: false, status: 409, error: error.message };
    }
    await markDeliveryFailed(
      session.id,
      error instanceof UnsupportedPdfCharacterError
        ? 'unsupported_pdf_character'
        : error instanceof GuestInvoicePdfContentError
          ? 'invoice_content_incomplete'
          : 'delivery_failed',
    );
    if (error instanceof UnsupportedPdfCharacterError) {
      return {
        ok: false,
        status: 422,
        error: 'This invoice contains text that cannot be rendered as a PDF.',
      };
    }
    if (error instanceof GuestInvoicePdfContentError) {
      return {
        ok: false,
        status: 422,
        error: error.message,
        code: 'invoice_content_incomplete',
      };
    }
    return {
      ok: false,
      status: 502,
      error: 'The PDF email could not be delivered. You can retry.',
    };
  }

  await prisma.guestInvoiceSession.update({
    where: { id: session.id },
    data: { deliveryStatus: 'sent' },
  });
  return { ok: true, email: session.email, pdfUrl: downloadUrl };
}

async function markDeliveryFailed(id: string, reason: string): Promise<void> {
  await prisma.guestInvoiceSession.update({
    where: { id },
    data: { deliveryStatus: 'failed', lastError: reason },
  });
}

async function markDeliveryReady(id: string): Promise<void> {
  await prisma.guestInvoiceSession.update({
    where: { id },
    data: { deliveryStatus: 'ready', lastError: null },
  });
}
