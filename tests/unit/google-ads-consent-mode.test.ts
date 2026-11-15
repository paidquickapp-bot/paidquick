// @polsia:user-owned — Google Ads Consent Mode v2 coverage (cookieless before choice, off after refusal).

import { beforeEach, describe, expect, it, vi } from 'vitest';

const CONSENT_KEY = 'paidquick:tiktok-consent';
let metaPixel: typeof import('@/lib/business/meta-pixel');

function makeStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, value),
  };
}

function gtagCalls(): unknown[][] {
  return (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));
}

describe('Google Ads Consent Mode v2', () => {
  beforeEach(async () => {
    vi.resetModules();
    Object.defineProperty(window, 'localStorage', { configurable: true, value: makeStorage() });
    Object.defineProperty(window, 'sessionStorage', { configurable: true, value: makeStorage() });
    window.history.replaceState({}, '', '/start');
    for (const script of document.head.querySelectorAll('script')) script.remove();
    Reflect.deleteProperty(window, 'gtag');
    Reflect.deleteProperty(window, 'dataLayer');
    Reflect.deleteProperty(window, 'fbq');
    Reflect.deleteProperty(window, '_fbq');
    metaPixel = await import('@/lib/business/meta-pixel');
    metaPixel.setMetaPixelSessionState(true, false, 'test-nonce');
  });

  it('loads the tag with every consent denied before the visitor chooses, and never Meta', () => {
    expect(metaPixel.trackGoogleAdsPageViewWithoutConsent()).toBe(true);
    const calls = gtagCalls();
    expect(calls[0]?.[0]).toBe('consent');
    expect(calls[0]?.[1]).toBe('default');
    expect(calls[0]?.[2]).toMatchObject({
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    });
    expect(calls.some((c) => c[0] === 'consent' && c[1] === 'update')).toBe(false);
    expect(calls.some((c) => c[0] === 'event' && c[1] === 'page_view')).toBe(true);
    expect(document.querySelectorAll('script[data-paidquick-google-ads]')).toHaveLength(1);
    expect(document.querySelectorAll('script[data-paidquick-meta]')).toHaveLength(0);
  });

  it('sends a cookieless Sign-up conversion once before the visitor chooses', () => {
    expect(metaPixel.trackMetaEvent('CompleteRegistration', {}, 'signup:1')).toBe(false);
    expect(metaPixel.trackMetaEvent('CompleteRegistration', {}, 'signup:1')).toBe(false);
    const conversions = gtagCalls().filter((c) => c[0] === 'event' && c[1] === 'conversion');
    expect(conversions).toHaveLength(1);
    expect(document.querySelectorAll('script[data-paidquick-meta]')).toHaveLength(0);
  });

  it('grants ad storage only after acceptance', () => {
    window.localStorage.setItem(CONSENT_KEY, 'accepted');
    expect(metaPixel.initializeMetaPixel('test-nonce')).toBe(true);
    const update = gtagCalls().find((c) => c[0] === 'consent' && c[1] === 'update');
    expect(update?.[2]).toMatchObject({ ad_storage: 'granted', ad_personalization: 'denied' });
  });

  it('stays off after refusal, for QA sessions and on admin pages', () => {
    window.localStorage.setItem(CONSENT_KEY, 'refused');
    expect(metaPixel.trackGoogleAdsPageViewWithoutConsent()).toBe(false);
    expect(metaPixel.trackMetaEvent('CompleteRegistration', {}, 'signup:2')).toBe(false);

    window.localStorage.removeItem(CONSENT_KEY);
    metaPixel.setMetaPixelSessionState(true, true, 'test-nonce');
    expect(metaPixel.trackGoogleAdsPageViewWithoutConsent()).toBe(false);

    metaPixel.setMetaPixelSessionState(true, false, 'test-nonce');
    window.history.replaceState({}, '', '/admin/analytics');
    expect(metaPixel.trackGoogleAdsPageViewWithoutConsent()).toBe(false);
    expect(document.querySelectorAll('script[data-paidquick-google-ads]')).toHaveLength(0);
    expect(gtagCalls().some((c) => c[0] === 'event')).toBe(false);
  });

  it('keeps the ad click id with url_passthrough while consent is denied', () => {
    expect(metaPixel.trackGoogleAdsPageViewWithoutConsent()).toBe(true);
    const calls = gtagCalls();
    const passthrough = calls.findIndex((c) => c[0] === 'set' && c[1] === 'url_passthrough');
    expect(passthrough).toBeGreaterThan(-1);
    expect(calls[passthrough]?.[2]).toBe(true);
    expect(passthrough).toBeLessThan(calls.findIndex((c) => c[0] === 'config'));
  });

  it('sends Sign-up and Pro trial conversions to the Ads Manager labels', () => {
    expect(metaPixel.trackMetaEvent('CompleteRegistration', {}, 'signup:3')).toBe(false);
    expect(metaPixel.trackMetaEvent('StartTrial', {}, 'trial:3')).toBe(false);
    const sendTo = gtagCalls()
      .filter((c) => c[0] === 'event' && c[1] === 'conversion')
      .map((c) => (c[2] as { send_to: string }).send_to);
    expect(sendTo).toEqual([
      'AW-18485608902/_sJdCO3jrrAdEMaD0O5E',
      'AW-18485608902/cqRHCNvbk7kdEMaD0O5E',
    ]);
  });

  it('puts the landing gclid back on the URL for a sign-up a few pages later, then restores it', () => {
    vi.useFakeTimers();
    window.history.replaceState({}, '', '/for/handyman?gclid=test-click-1');
    expect(metaPixel.trackGoogleAdsPageViewWithoutConsent()).toBe(true);
    window.history.replaceState({}, '', '/signup');
    let urlAtConversion = '';
    const layer = window.dataLayer ?? [];
    const originalPush = layer.push.bind(layer);
    layer.push = (...entries: unknown[]) => {
      const args = Array.from(entries[0] as ArrayLike<unknown>);
      if (args[0] === 'event' && args[1] === 'conversion') urlAtConversion = window.location.href;
      return originalPush(...entries);
    };
    expect(metaPixel.trackMetaEvent('CompleteRegistration', {}, 'signup:4')).toBe(false);
    expect(urlAtConversion).toContain('gclid=test-click-1');
    vi.advanceTimersByTime(2000);
    expect(window.location.search).toBe('');
    vi.useRealTimers();
  });

  it('forgets the click id after refusal', () => {
    window.history.replaceState({}, '', '/for/handyman?gclid=test-click-2');
    expect(metaPixel.trackGoogleAdsPageViewWithoutConsent()).toBe(true);
    expect(window.sessionStorage.getItem('paidquick:google-ad-click')).toContain('test-click-2');
    metaPixel.revokeMetaPixelConsent();
    expect(window.sessionStorage.getItem('paidquick:google-ad-click')).toBeNull();
  });
});
