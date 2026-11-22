// @polsia:user-owned — turns the QA-guest marker on or off for this browser, then goes back to the site.

import {
  QA_GUEST_COOKIE,
  QA_GUEST_COOKIE_MAX_AGE_SECONDS,
  safeQaGuestNextPath,
} from '@/lib/business/qa-guest';

/**
 * GET /api/qa-guest?next=/invoice      -> this browser is QA from now on (events excluded)
 * GET /api/qa-guest?off=1&next=/        -> back to a normal visitor
 */
export function GET(request: Request) {
  const url = new URL(request.url);
  const off = url.searchParams.get('off') === '1';
  const next = safeQaGuestNextPath(url.searchParams.get('next'));
  const cookie = off
    ? `${QA_GUEST_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure`
    : `${QA_GUEST_COOKIE}=1; Path=/; Max-Age=${QA_GUEST_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax; Secure`;
  return new Response(null, {
    status: 303,
    headers: {
      // Relative on purpose: behind the DigitalOcean proxy request.url is https://localhost:8080,
      // so an absolute URL built from it sent people to a dead localhost page (seen live Nov 22).
      location: next,
      'set-cookie': cookie,
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}
