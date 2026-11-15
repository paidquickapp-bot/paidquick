// @polsia:user-owned — one-click unsubscribe for account holders who ticked marketing at sign-up.
import 'server-only';

import { NextResponse } from 'next/server';
import { verifyAccountMarketingUnsubscribeToken } from '@/lib/business/account-marketing-unsubscribe';
import { normalizeGuestEmail } from '@/lib/business/guest-invoice-verification';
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

  const userId = verifyAccountMarketingUnsubscribeToken(token);
  const user = userId
    ? await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } })
    : null;
  if (!user)
    return html('Unsubscribe link invalid', 'This unsubscribe link is no longer valid.', 404);

  const now = new Date();
  await prisma.accountMarketingConsent.upsert({
    where: { userId: user.id },
    create: { userId: user.id, marketingOptIn: false, marketingOptedOutAt: now },
    update: { marketingOptIn: false, marketingOptedOutAt: now },
  });
  // Same address on a guest invoice request: stop those promotional emails too.
  await prisma.guestInvoiceSession.updateMany({
    where: { email: normalizeGuestEmail(user.email), marketingOptedOutAt: null },
    data: { marketingOptedOutAt: now },
  });
  return html(
    'You are unsubscribed',
    'You will not receive any more PaidQuick promotional emails.',
  );
}
