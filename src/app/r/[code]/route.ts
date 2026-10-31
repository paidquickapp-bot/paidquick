// @polsia:user-owned — public referral link: /r/{code} records a click, sets pq_ref, redirects home.
import 'server-only';

import { type NextRequest, NextResponse } from 'next/server';
import { findReferralCode, recordReferralClick } from '@/lib/business/referrals';
import {
  normalizeReferralCode,
  REFERRAL_COOKIE,
  REFERRAL_COOKIE_MAX_AGE_SECONDS,
  referralLandingPath,
  shouldSetReferralCookie,
} from '@/lib/business/referrals-rules';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, context: { params: Promise<{ code: string }> }) {
  const { code: rawCode } = await context.params;
  const search = request.nextUrl.searchParams;
  const code = normalizeReferralCode(rawCode);
  const referralCode = code ? await findReferralCode(code).catch(() => null) : null;

  const location = referralLandingPath(search, referralCode?.language ?? null);
  const response = new NextResponse(null, {
    status: 307,
    headers: { location, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
  // Unknown codes just redirect: no click, no cookie.
  if (!referralCode) return response;

  await recordReferralClick({
    codeId: referralCode.id,
    landingPath: location.split('?')[0] ?? '/',
    utmSource: search.get('utm_source'),
    utmMedium: search.get('utm_medium'),
    utmCampaign: search.get('utm_campaign'),
  }).catch(() => undefined);

  const existingCode = normalizeReferralCode(request.cookies.get(REFERRAL_COOKIE)?.value);
  const existingCodeIsKnown =
    existingCode === referralCode.code ||
    (existingCode ? Boolean(await findReferralCode(existingCode).catch(() => null)) : false);
  if (
    shouldSetReferralCookie({ existingCode, existingCodeIsKnown, incomingCode: referralCode.code })
  ) {
    response.cookies.set(REFERRAL_COOKIE, referralCode.code, {
      path: '/',
      maxAge: REFERRAL_COOKIE_MAX_AGE_SECONDS,
      sameSite: 'lax',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
    });
  }
  return response;
}
