// @polsia:user-owned — safe HTML response pages for anonymous invoice confirmation links.
import { canonicalUrl } from '@/lib/business/canonical-url';
import { escapeHtml } from '@/lib/email/templates';

export function guestInvoiceConfirmationPage(input: {
  title: string;
  message: string;
  status: number;
  confirmationToken?: string;
  confirmationRequestToken?: string;
  recoveryToken?: string;
  recoveryConfirmationToken?: string;
  proTrialLink?: boolean;
}): Response {
  const action = input.proTrialLink
    ? ''
    : input.confirmationToken
      ? `<form method="post" action="${escapeHtml(canonicalUrl('api/guest-invoice/confirm'))}" style="margin:24px 0;"><input type="hidden" name="token" value="${escapeHtml(input.confirmationToken)}">${input.confirmationRequestToken ? `<input type="hidden" name="request" value="${escapeHtml(input.confirmationRequestToken)}">` : ''}<button type="submit" style="padding:10px 16px;cursor:pointer;">Confirm email and send PDF</button></form>`
      : input.recoveryToken
        ? `<form method="post" action="${escapeHtml(canonicalUrl('api/guest-invoice/recover'))}" style="margin:24px 0;"><input type="hidden" name="request" value="${escapeHtml(input.recoveryToken)}"><button type="submit" style="padding:10px 16px;cursor:pointer;">Resend link</button></form>`
        : input.recoveryConfirmationToken
          ? `<form method="post" action="${escapeHtml(canonicalUrl('api/guest-invoice/recover'))}" style="margin:24px 0;"><input type="hidden" name="confirmation" value="${escapeHtml(input.recoveryConfirmationToken)}"><button type="submit" style="padding:10px 16px;cursor:pointer;">Resend link</button></form>`
          : `<p><a href="${escapeHtml(canonicalUrl('invoice'))}">Start a new PDF request</a></p>`;
  const proTrialLink = input.proTrialLink
    ? '<p><a href="/signup?plan=monthly" style="display:inline-block;margin:0 0 24px;padding:10px 16px;border-radius:6px;background:#17212b;color:#fff;text-decoration:none;">Start 7-day Pro trial</a></p>'
    : '';
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(input.title)} · PaidQuick</title></head><body style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:48px auto;padding:24px;color:#17212b"><h1>${escapeHtml(input.title)}</h1><p>${escapeHtml(input.message)}</p>${action}${proTrialLink}<p><a href="${escapeHtml(canonicalUrl('invoice'))}">Return to the invoice maker</a></p></body></html>`,
    {
      status: input.status,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    },
  );
}
