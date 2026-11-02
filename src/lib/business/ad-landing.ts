// @polsia:user-owned — server-safe helpers for the paid-ad landing pages (/start, /tiktok).
// Kept out of the 'use client' component file so server pages can call them.

export const AD_LANDING_FORM_ID = 'make-invoice';

const attributionKeys = [
  'fbclid',
  'ttclid',
  'gclid',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const;

/** Pro trial signup link that keeps the ad click's attribution parameters. */
export function adLandingTrialHref(
  params: Record<string, string | string[] | undefined> | undefined,
): string {
  const query = new URLSearchParams({ plan: 'monthly' });
  for (const key of attributionKeys) {
    const value = params?.[key];
    if (typeof value === 'string' && value) query.set(key, value);
  }
  return `/signup?${query.toString()}`;
}
