import 'server-only';

/** True when the request carries the shared CRON_SECRET used by scheduled jobs. */
export function isAuthorizedCronRequest(request: Request): boolean {
  const expected = process.env.CRON_SECRET?.trim();
  return Boolean(expected) && request.headers.get('authorization') === `Bearer ${expected}`;
}
