// @polsia:user-owned — account-free unsubscribe endpoint for guest invoice follow-ups.
import 'server-only';

import { NextResponse } from 'next/server';
import { guestInvoiceUnsubscribeToken } from '@/lib/business/guest-invoice-follow-up';
import { hashGuestSecret, normalizeGuestEmail } from '@/lib/business/guest-invoice-verification';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

function html(title: string, message: string, status = 200): NextResponse {
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · PaidQuick</title></head><body style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:48px auto;padding:24px;color:#17212b"><h1>${title}</h1><p>${message}</p><p><a href="https://www.paidquickapp.com/">Return to PaidQuick</a></p></body></html>`,
    {
      status,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
    },
  );
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token')?.trim();
  if (!token)
    return html('Unsubscribe link invalid', 'This unsubscribe link is missing its token.', 400);

  const separator = token.indexOf('.');
  const sessionId = separator > 0 ? token.slice(0, separator) : '';
  const session = sessionId
    ? await prisma.guestInvoiceSession.findUnique({
        where: { id: sessionId },
        select: { id: true, email: true, accessTokenHash: true, marketingOptedOutAt: true },
      })
    : null;
  if (
    !session ||
    hashGuestSecret(token) !== hashGuestSecret(guestInvoiceUnsubscribeToken(session))
  ) {
    return html('Unsubscribe link invalid', 'This unsubscribe link is no longer valid.', 404);
  }

  await prisma.guestInvoiceSession.updateMany({
    where: { email: normalizeGuestEmail(session.email), marketingOptedOutAt: null },
    data: { marketingOptedOutAt: new Date() },
  });
  return html(
    'You are unsubscribed',
    'You will not receive any more PaidQuick promotional emails for this invoice.',
  );
}
