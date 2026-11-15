// @polsia:user-owned — consent-gated Meta browser pixel adapter.

'use client';

import {
  initializeGoogleAds,
  isGoogleAdsTagLoaded,
  loadGoogleAdsTag,
  revokeGoogleAdsConsent,
  trackGoogleAdsPageView,
  trackGoogleAdsSignup,
  trackGoogleAdsTrial,
} from '@/lib/business/google-ads';
import { isTikTokEligiblePath, readTikTokConsent } from '@/lib/business/tiktok-pixel';

export const META_PIXEL_ID = '2106812539953646';
export const META_SECONDARY_PIXEL_ID = '1858112375186215';

export type MetaEventName =
  | 'PageView'
  | 'Lead'
  | 'CompleteRegistration'
  | 'StartTrial'
  | 'Subscribe';
export type MetaEventParams = Record<string, string | number | boolean>;

type MetaPixelQueue = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: MetaPixelQueue;
  loaded?: boolean;
  version?: string;
};

declare global {
  interface Window {
    fbq?: MetaPixelQueue;
    _fbq?: MetaPixelQueue;
  }
}

let scriptRequested = false;
let sessionChecked = false;
let qaSession = false;
let scriptNonce: string | undefined;

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export function isMetaPageViewEligiblePath(pathname: string): boolean {
  return !isAdminPath(pathname) && isTikTokEligiblePath(pathname);
}

function isMetaEventEligiblePath(pathname: string): boolean {
  return !isAdminPath(pathname) && (isTikTokEligiblePath(pathname) || pathname === '/dashboard');
}

export function setMetaPixelSessionState(
  ready: boolean,
  isQaSession: boolean,
  nonce?: string,
): void {
  sessionChecked = ready;
  qaSession = isQaSession;
  scriptNonce = nonce;
}

function getQueue(): MetaPixelQueue {
  if (window.fbq) return window.fbq;

  const queue = ((...args: unknown[]) => {
    if (queue.callMethod) queue.callMethod(...args);
    else queue.queue.push(args);
  }) as MetaPixelQueue;
  queue.queue = [];
  queue.push = queue;
  queue.loaded = true;
  queue.version = '2.0';
  window.fbq = queue;
  window._fbq = queue;
  return queue;
}

function trackingAllowed(): boolean {
  return (
    typeof window !== 'undefined' &&
    sessionChecked &&
    !qaSession &&
    readTikTokConsent() === 'accepted' &&
    isMetaEventEligiblePath(window.location.pathname)
  );
}

/**
 * Google Ads in Consent Mode v2: on eligible public pages, for non-QA visitors who have not
 * refused tracking, load the tag with consent denied (cookieless pings only). Accepting the
 * banner later upgrades it through initializeMetaPixel -> initializeGoogleAds.
 */
function googleAdsCookielessAllowed(): boolean {
  return (
    typeof window !== 'undefined' &&
    sessionChecked &&
    !qaSession &&
    readTikTokConsent() !== 'refused' &&
    isMetaEventEligiblePath(window.location.pathname)
  );
}

export function initializeGoogleAdsWithoutConsent(nonce?: string): boolean {
  if (!googleAdsCookielessAllowed()) return false;
  loadGoogleAdsTag(nonce ?? scriptNonce, readTikTokConsent() === 'accepted');
  return true;
}

/** Cookieless Google Ads page view for visitors who have not accepted (or refused) yet. */
export function trackGoogleAdsPageViewWithoutConsent(): boolean {
  if (!googleAdsCookielessAllowed() || !isMetaPageViewEligiblePath(window.location.pathname)) {
    return false;
  }
  if (!isGoogleAdsTagLoaded()) initializeGoogleAdsWithoutConsent();
  trackGoogleAdsPageView();
  return true;
}

export function initializeMetaPixel(nonce?: string): boolean {
  if (typeof window === 'undefined' || !trackingAllowed()) return false;

  const queue = getQueue();
  if (!scriptRequested) {
    queue('init', META_PIXEL_ID);
    queue('init', META_SECONDARY_PIXEL_ID);
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    script.dataset.paidquickMeta = 'true';
    if (nonce) script.nonce = nonce;
    scriptRequested = true;
    document.head.appendChild(script);
  }
  queue('consent', 'grant');
  // The Google Ads tag shares the Meta pixel's consent, QA and page checks.
  initializeGoogleAds(nonce);
  return true;
}

export function revokeMetaPixelConsent(): void {
  revokeGoogleAdsConsent();
  if (typeof window === 'undefined' || !scriptRequested || !window.fbq) return;
  window.fbq('consent', 'revoke');
}

function eventWasSent(eventId: string): boolean {
  try {
    return window.localStorage.getItem(`paidquick:meta:event:${eventId}`) === '1';
  } catch {
    return false;
  }
}

function markEventSent(eventId: string): void {
  try {
    window.localStorage.setItem(`paidquick:meta:event:${eventId}`, '1');
  } catch {
    // Event deduplication is best effort; tracking never blocks the product.
  }
}

export function trackMetaEvent(
  event: MetaEventName,
  params: MetaEventParams = {},
  eventId?: string,
): boolean {
  if (typeof window === 'undefined') return false;
  if (!trackingAllowed()) {
    // Consent Mode v2: a sign-up or a Pro trial start still reaches Google as a cookieless
    // conversion (no ad cookies) when the visitor has neither accepted nor refused. Meta and
    // TikTok stay off.
    if (
      (event === 'CompleteRegistration' || event === 'StartTrial') &&
      googleAdsCookielessAllowed()
    ) {
      if (eventId && eventWasSent(eventId)) return false;
      if (!isGoogleAdsTagLoaded()) initializeGoogleAdsWithoutConsent();
      if (event === 'CompleteRegistration') trackGoogleAdsSignup(eventId);
      else trackGoogleAdsTrial(eventId);
      if (eventId) markEventSent(eventId);
    }
    return false;
  }
  if (event === 'PageView' && !isMetaPageViewEligiblePath(window.location.pathname)) {
    return false;
  }

  if (eventId && eventWasSent(eventId)) return false;
  if (!scriptRequested && !initializeMetaPixel(scriptNonce)) return false;
  const queue = getQueue();
  if (eventId) {
    queue('track', event, params, { eventID: eventId });
    markEventSent(eventId);
  } else if (event === 'PageView') {
    queue('track', 'PageView');
  } else {
    queue('track', event, params);
  }
  if (event === 'PageView') trackGoogleAdsPageView();
  if (event === 'CompleteRegistration') trackGoogleAdsSignup(eventId);
  if (event === 'StartTrial') trackGoogleAdsTrial(eventId);
  return true;
}
