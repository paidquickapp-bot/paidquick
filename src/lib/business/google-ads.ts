// @polsia:user-owned — Google Ads tag (gtag.js) in Consent Mode v2 and the Sign-up conversion.
//
// The tag loads on the same public pages as the Meta pixel for visitors who have not refused
// tracking. Until the visitor accepts, every Google consent signal stays DENIED, so Google only
// receives cookieless pings (no ad cookies, no personalization). Accepting the banner grants
// ad_storage and ad_user_data; ad personalization and analytics storage always stay denied.

'use client';

export const GOOGLE_ADS_ID = 'AW-18485608902';
/** Google Ads conversion action "Sign-up" (counted once per ad click). */
export const GOOGLE_ADS_SIGNUP_SEND_TO = 'AW-18485608902/_sJdCO3jrrAdEMaD0O5E';
/**
 * Google Ads conversion action "Pro trial started" ("AW-…/label"). Create the action in Google Ads
 * > Goals, then set NEXT_PUBLIC_GOOGLE_ADS_TRIAL_SEND_TO at build time (or paste the value here).
 * While it is empty, trial conversions are simply not sent.
 */
export const GOOGLE_ADS_TRIAL_SEND_TO = googleAdsSendTo(
  process.env.NEXT_PUBLIC_GOOGLE_ADS_TRIAL_SEND_TO,
);

/** Accepts only this account's "AW-<id>/<label>" format; anything else disables the conversion. */
export function googleAdsSendTo(value: string | undefined): string {
  const trimmed = value?.trim() ?? '';
  return trimmed.startsWith(`${GOOGLE_ADS_ID}/`) && /^AW-\d+\/[A-Za-z0-9_-]+$/.test(trimmed)
    ? trimmed
    : '';
}

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

let scriptRequested = false;
let consentGranted = false;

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

const DENIED_CONSENT = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
} as const;

/**
 * Loads gtag.js once in Consent Mode v2. `granted` = the visitor accepted optional ad measurement.
 * Callers must already have checked the page, QA session and that the visitor did not refuse.
 */
export function loadGoogleAdsTag(nonce: string | undefined, granted: boolean): void {
  if (typeof window === 'undefined') return;
  const gtag = getGtag();
  if (!scriptRequested) {
    // The default must be queued before 'js'/'config' so the first hit already carries it.
    gtag('consent', 'default', { ...DENIED_CONSENT, wait_for_update: 500 });
  }
  if (granted && !consentGranted) {
    consentGranted = true;
    gtag('consent', 'update', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    });
  }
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

/** Called once the visitor has accepted optional ad measurement. */
export function initializeGoogleAds(nonce?: string): void {
  loadGoogleAdsTag(nonce, true);
}

export function isGoogleAdsTagLoaded(): boolean {
  return scriptRequested;
}

export function revokeGoogleAdsConsent(): void {
  consentGranted = false;
  if (typeof window === 'undefined' || !window.gtag) return;
  window.gtag('consent', 'update', DENIED_CONSENT);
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

/** Reports one "Pro trial started" conversion. No-op until the trial conversion label is set. */
export function trackGoogleAdsTrial(transactionId?: string): void {
  if (typeof window === 'undefined' || !scriptRequested || !GOOGLE_ADS_TRIAL_SEND_TO) return;
  getGtag()('event', 'conversion', {
    send_to: GOOGLE_ADS_TRIAL_SEND_TO,
    value: 0.0,
    currency: 'USD',
    ...(transactionId ? { transaction_id: transactionId } : {}),
  });
}
