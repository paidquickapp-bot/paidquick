// @polsia:user-owned — PostHog product analytics: shared config and server-side capture.
//
// The project key is a public, write-only ingestion key (it ships in the browser bundle by
// design), so it lives here like the TikTok/Meta pixel ids. Server-side capture is used for
// account events (signup, email verification) so they are counted even when the browser
// blocks analytics scripts.

import {
  DEFAULT_REPORT_EMAIL_EXCLUSIONS,
  isReportExcludedEmail,
} from '@/lib/business/report-exclusion-rules';

export const POSTHOG_PROJECT_KEY = 'phc_n49aPXbdN4HYHCvQgFkVAebdUjwpP9omaVq8JrBKeLDa';
export const POSTHOG_API_HOST = 'https://us.i.posthog.com';
export const POSTHOG_ASSETS_HOST = 'https://us-assets.i.posthog.com';

const POSTHOG_EXCLUDED_EMAILS: ReadonlySet<string> = new Set(DEFAULT_REPORT_EMAIL_EXCLUSIONS);

/**
 * Accounts that must never reach analytics: QA / impersonation fixtures (@example.invalid)
 * and the owner's own logins (the same default list the Admin reports exclude).
 */
export function isPostHogExcludedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return isReportExcludedEmail(email, POSTHOG_EXCLUDED_EMAILS);
}

type CaptureProperties = Record<string, string | number | boolean | null | undefined>;

/**
 * Sends one event to PostHog from the server. Fail-open: analytics must never block or
 * break the product action that triggered it, so errors and timeouts are swallowed.
 */
export async function capturePostHogServerEvent(
  event: string,
  distinctId: string,
  properties: CaptureProperties = {},
): Promise<void> {
  if (process.env.NODE_ENV === 'test' || process.env.POLSIA_STATIC_CHECK) return;
  try {
    await fetch(`${POSTHOG_API_HOST}/i/v0/e/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: POSTHOG_PROJECT_KEY,
        event,
        distinct_id: distinctId,
        timestamp: new Date().toISOString(),
        properties: { ...properties, $lib: 'paidquick-server' },
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Telemetry is best-effort.
  }
}
