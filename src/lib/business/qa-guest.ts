// @polsia:user-owned — marks a signed-out browser as our own QA so its events stay out of reports.

/**
 * Cookie set by /api/qa-guest. A browser that carries it is our own QA (owner or AI tester
 * working signed out), so its product events are stored as test traffic and the whole visitor
 * is left out of Admin > Event analytics. Anyone could set it, but it only hides that one
 * browser's own events, so it carries no risk.
 */
export const QA_GUEST_COOKIE = 'pq_qa';
export const QA_GUEST_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function isQaGuestFromHeaders(headers: Headers | undefined): boolean {
  const cookie = headers?.get('cookie') ?? '';
  return new RegExp(`(?:^|;\\s*)${QA_GUEST_COOKIE}=1(?:;|$)`).test(cookie);
}

/** Only same-site paths ("/invoice?lang=es"); anything else falls back to /invoice. */
export function safeQaGuestNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/invoice';
  }
  return value.slice(0, 512);
}
