// @polsia:user-owned — consent-gated Google Ads tag (gtag.js) and the Sign-up conversion.
//
// Loaded only after the visitor accepts tracking cookies, on the same pages as the Meta pixel
// (meta-pixel.ts calls in here), so the two never disagree about consent or QA sessions.

'use client';

export const GOOGLE_ADS_ID = 'AW-18485608902';
/** Google Ads conversion action "Sign-up" (counted once per ad click). */
export const GOOGLE_ADS_SIGNUP_SEND_TO = 'AW-18485608902/_sJdCO3jrrAdEMaD0O5E';

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

let scriptRequested = false;

function getGtag(): Gtag {
  if (window.gtag) return window.gtag;
  window.dataLayer = window.dataLayer ?? [];
  // gtag.js reads the Arguments object, not an array, so this must be a function expression.
  window.gtag = function gtag() {
    // biome-ignore lint/complexity/noArguments: gtag.js requires the Arguments object.
    window.dataLayer?.push(arguments);
  };
  return window.gtag;
}

/** Loads gtag.js once. Callers must already have checked consent and eligibility. */
export function initializeGoogleAds(nonce?: string): void {
  if (typeof window === 'undefined') return;
  const gtag = getGtag();
  gtag('consent', 'update', {
    ad_storage: 'granted',
    ad_user_data: 'granted',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
  });
  if (scriptRequested) return;
  scriptRequested = true;
  gtag('js', new Date());
  // Page views are sent by trackGoogleAdsPageView so client-side navigations count too.
  gtag('config', GOOGLE_ADS_ID, { send_page_view: false });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`;
  script.dataset.paidquickGoogleAds = 'true';
  if (nonce) script.nonce = nonce;
  document.head.appendChild(script);
}

export function revokeGoogleAdsConsent(): void {
  if (typeof window === 'undefined' || !window.gtag) return;
  window.gtag('consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied' });
}

export function trackGoogleAdsPageView(): void {
  if (typeof window === 'undefined' || !scriptRequested) return;
  getGtag()('event', 'page_view', {
    send_to: GOOGLE_ADS_ID,
    page_path: window.location.pathname,
  });
}

/** Reports one Sign-up conversion. `transactionId` lets Google drop duplicates. */
export function trackGoogleAdsSignup(transactionId?: string): void {
  if (typeof window === 'undefined' || !scriptRequested) return;
  getGtag()('event', 'conversion', {
    send_to: GOOGLE_ADS_SIGNUP_SEND_TO,
    value: 1.0,
    currency: 'USD',
    ...(transactionId ? { transaction_id: transactionId } : {}),
  });
}
