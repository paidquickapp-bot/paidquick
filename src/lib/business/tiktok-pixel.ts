// @polsia:user-owned — consent-gated TikTok browser pixel adapter.

'use client';

import { isNativeApp } from '@/lib/business/native-app';

export const TIKTOK_PIXEL_ID = 'DBBCDNJC77U73JC3S9A0';
export const TIKTOK_CONSENT_STORAGE_KEY = 'paidquick:tiktok-consent';
export const TRACKING_CONSENT_CHANGED_EVENT = 'paidquick:tracking-consent-changed';

export type TikTokConsent = 'unknown' | 'accepted' | 'refused';

export type TikTokBrowserEventName =
  | 'PageView'
  | 'ClickButton'
  | 'RegistrationStart'
  | 'CompleteRegistration'
  | 'StartTrial'
  | 'SubmitForm'
  | 'EmailVerification'
  | 'InvoiceEmailSent';

export type TikTokEventParams = Record<string, string | number | boolean>;

type TikTokQueue = unknown[] & { [key: string]: unknown };

const queueMethods = [
  'page',
  'track',
  'identify',
  'instances',
  'debug',
  'on',
  'off',
  'once',
  'ready',
  'alias',
  'group',
  'enableCookie',
  'disableCookie',
  'holdConsent',
  'revokeConsent',
  'grantConsent',
] as const;

declare global {
  interface Window {
    TiktokAnalyticsObject?: string;
    ttq?: TikTokQueue;
  }
}

let scriptRequested = false;

function queueMethod(queue: TikTokQueue, method: string, ...args: unknown[]): void {
  const handler = queue[method];
  if (typeof handler === 'function') {
    (handler as (...values: unknown[]) => void)(...args);
    return;
  }
  queue.push([method, ...args]);
}

function getQueue(): TikTokQueue {
  if (window.ttq) return window.ttq;

  const queue = [] as unknown[] as TikTokQueue;
  window.TiktokAnalyticsObject = 'ttq';
  queue.methods = queueMethods;
  for (const method of queueMethods) {
    queue[method] = (...args: unknown[]) => queue.push([method, ...args]);
  }
  window.ttq = queue;
  return queue;
}

function readStoredValue(): TikTokConsent {
  try {
    const value = window.localStorage.getItem(TIKTOK_CONSENT_STORAGE_KEY);
    return value === 'accepted' || value === 'refused' ? value : 'unknown';
  } catch {
    return 'unknown';
  }
}

export function readTikTokConsent(): TikTokConsent {
  if (typeof window === 'undefined') return 'unknown';
  // The phone apps never load ad pixels (TikTok, Meta or Google): treated as declined.
  if (isNativeApp()) return 'refused';
  return readStoredValue();
}

export function saveTikTokConsent(consent: Exclude<TikTokConsent, 'unknown'>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TIKTOK_CONSENT_STORAGE_KEY, consent);
  } catch {
    // Consent controls must remain usable when storage is blocked.
  }
  window.dispatchEvent(new CustomEvent(TRACKING_CONSENT_CHANGED_EVENT, { detail: consent }));
}

export function isTikTokEligiblePath(pathname: string): boolean {
  return !(
    pathname === '/login' ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/')
  );
}

export function initializeTikTokPixel(nonce?: string): boolean {
  if (typeof window === 'undefined' || readStoredValue() !== 'accepted') return false;

  const queue = getQueue();
  if (!scriptRequested) {
    const instances = (queue._i as Record<string, unknown> | undefined) ?? {};
    instances[TIKTOK_PIXEL_ID] = [];
    queue._i = instances;
    queue._t = {
      ...(queue._t as Record<string, number> | undefined),
      [TIKTOK_PIXEL_ID]: Date.now(),
    };
    queue._o = { ...(queue._o as Record<string, unknown> | undefined), [TIKTOK_PIXEL_ID]: {} };
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${TIKTOK_PIXEL_ID}&lib=ttq`;
    script.dataset.paidquickTikTok = 'true';
    if (nonce) script.nonce = nonce;
    document.head.appendChild(script);
    scriptRequested = true;
    queueMethod(queue, 'grantConsent');
  }
  return true;
}

function eventWasSent(eventId: string): boolean {
  try {
    return window.sessionStorage.getItem(`paidquick:tiktok:event:${eventId}`) === '1';
  } catch {
    return false;
  }
}

function markEventSent(eventId: string): void {
  try {
    window.sessionStorage.setItem(`paidquick:tiktok:event:${eventId}`, '1');
  } catch {
    // Event deduplication is best effort; tracking never blocks the product.
  }
}

export function trackTikTokEvent(
  event: TikTokBrowserEventName,
  params: TikTokEventParams = {},
  eventId?: string,
): boolean {
  if (
    typeof window === 'undefined' ||
    readStoredValue() !== 'accepted' ||
    !isTikTokEligiblePath(window.location.pathname) ||
    !scriptRequested
  ) {
    return false;
  }

  if (eventId && eventWasSent(eventId)) return false;
  const queue = getQueue();
  if (event === 'PageView') {
    queueMethod(queue, 'page');
  } else {
    queueMethod(queue, 'track', event, eventId ? { ...params, event_id: eventId } : params);
  }
  if (eventId) markEventSent(eventId);
  return true;
}
