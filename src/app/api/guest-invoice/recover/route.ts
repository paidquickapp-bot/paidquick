// @polsia:user-owned — one-click recovery for stale anonymous invoice PDF links.
import 'server-only';

import {
  resendGuestInvoiceConfirmation,
  resendGuestInvoiceConfirmationByChallengeToken,
} from '@/lib/business/guest-invoice-confirmation';
import { guestInvoiceConfirmationPage } from '@/lib/business/guest-invoice-confirmation-page';
import { FREE_INVOICE_LIMIT_MESSAGE } from '@/lib/contracts/invoice-usage';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const accessToken = form?.get('request');
  const confirmationToken = form?.get('confirmation');
  if (
    (typeof accessToken !== 'string' || accessToken.trim().length < 20) &&
    (typeof confirmationToken !== 'string' || confirmationToken.trim().length < 20)
  ) {
    return guestInvoiceConfirmationPage({
      title: 'New link unavailable',
      message:
        'This confirmation page does not include a recoverable invoice request. Start a new PDF request from the invoice maker.',
      status: 400,
    });
  }

  const normalizedAccessToken = typeof accessToken === 'string' ? accessToken.trim() : null;
  const normalizedConfirmationToken =
    typeof confirmationToken === 'string' ? confirmationToken.trim() : null;
  const result = normalizedAccessToken
    ? await resendGuestInvoiceConfirmation({ accessToken: normalizedAccessToken })
    : await resendGuestInvoiceConfirmationByChallengeToken(normalizedConfirmationToken ?? '');
  if (!result.ok) {
    return guestInvoiceConfirmationPage({
      title:
        result.error === FREE_INVOICE_LIMIT_MESSAGE
          ? 'Monthly free PDF limit reached'
          : result.status === 404
            ? 'Invoice PDF request unavailable'
            : 'We could not send a new link',
      message:
        result.error === FREE_INVOICE_LIMIT_MESSAGE || result.status === 404
          ? result.error
          : `${result.error} Try again shortly.`,
      status: result.status,
      recoveryToken:
        result.status === 404 || result.error === FREE_INVOICE_LIMIT_MESSAGE
          ? undefined
          : (normalizedAccessToken ?? undefined),
      recoveryConfirmationToken:
        result.status === 404 || result.error === FREE_INVOICE_LIMIT_MESSAGE
          ? undefined
          : (normalizedConfirmationToken ?? undefined),
      proTrialLink: result.error === FREE_INVOICE_LIMIT_MESSAGE,
    });
  }

  return guestInvoiceConfirmationPage({
    title: 'A new confirmation link is on its way',
    message: `Check ${result.emailMasked} for a fresh link. It expires in 24 hours, and older links no longer work.`,
    status: 200,
  });
}
