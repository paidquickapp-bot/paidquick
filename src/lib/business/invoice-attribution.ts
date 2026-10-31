// @polsia:user-owned — server and client-safe free invoice attribution policy.

import type { DocumentSpec } from '@/lib/pdf/schema';

/** Required, non-removable footer on every free (guest and Free account) invoice PDF. */
export const PAIDQUICK_ATTRIBUTION = 'Made with PaidQuick · paidquickapp.com';
export const TRIAL_PAIDQUICK_ATTRIBUTION = 'Sent with PaidQuick';
export const DEFAULT_PRO_HIDE_PAIDQUICK_FOOTER = true;

function withoutPaidQuickAttribution(footer: string): string {
  return footer
    .replace(/\s*[·|-]?\s*paidquickapp\.com/gi, '')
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
