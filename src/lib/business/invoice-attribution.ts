// @polsia:user-owned — server and client-safe free invoice attribution policy.

import type { DocumentSpec } from '@/lib/pdf/schema';

/** Required, non-removable footer on every free (guest and Free account) invoice PDF. */
export const PAIDQUICK_ATTRIBUTION = 'Made with PaidQuick · paidquickapp.com';
export const TRIAL_PAIDQUICK_ATTRIBUTION = 'Sent with PaidQuick';
export const DEFAULT_PRO_HIDE_PAIDQUICK_FOOTER = true;

/**
 * Free footer for a signed-in Free account: same text, but the link is the account's
 * Refer & Earn link. Guests keep PAIDQUICK_ATTRIBUTION.
 */
export function referralInvoiceAttribution(code: string | null | undefined): string {
  return code && /^[a-z0-9]{4,24}$/.test(code)
    ? `Made with PaidQuick · paidquickapp.com/r/${code}`
    : PAIDQUICK_ATTRIBUTION;
}

function withoutPaidQuickAttribution(footer: string): string {
  return footer
    .replace(/\s*[·|-]?\s*paidquickapp\.com(?:\/r\/[a-z0-9]+)?/gi, '')
    .replace(/\s*Made with PaidQuick\.?/gi, '')
    .replace(/\s*Generated with PaidQuick\.?/gi, '')
    .replace(/\s*Sent with PaidQuick\.?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function applyInvoiceAttribution<T extends DocumentSpec>(
  document: T,
  hideAttribution: boolean,
  attribution = PAIDQUICK_ATTRIBUTION,
): T {
  const baseFooter = withoutPaidQuickAttribution(document.footer ?? '');
  const footer = hideAttribution ? baseFooter : [baseFooter, attribution].filter(Boolean).join(' ');
  return { ...document, footer };
}
