// @polsia:user-owned — consent and initialization coverage for the Meta Pixel adapter.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const META_CONSENT_STORAGE_KEY = 'paidquick:tiktok-consent';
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

describe('consent-gated Meta Pixel adapter', () => {
  beforeEach(async () => {
    vi.resetModules();
    Object.defineProperty(window, 'localStorage', { configurable: true, value: makeStorage() });
    Object.defineProperty(window, 'sessionStorage', { configurable: true, value: makeStorage() });
    window.localStorage.setItem(META_CONSENT_STORAGE_KEY, 'accepted');
    window.history.replaceState({}, '', '/invoice');
    document.head
      .querySelectorAll('script[data-paidquick-meta]')
      .forEach((script) => script.remove());
    Reflect.deleteProperty(window, 'fbq');
    Reflect.deleteProperty(window, '_fbq');

    metaPixel = await import('@/lib/business/meta-pixel');
    metaPixel.setMetaPixelSessionState(true, false, 'test-nonce');
  });

  it('initializes both IDs in order, loads one base script, and queues one shared page view', () => {
    expect(metaPixel.initializeMetaPixel('test-nonce')).toBe(true);
    expect(metaPixel.initializeMetaPixel()).toBe(true);
    expect(metaPixel.trackMetaEvent('PageView')).toBe(true);

    const queue = window.fbq?.queue ?? [];
    expect(queue.filter(([method]) => method === 'init')).toEqual([
      ['init', '2106812539953646'],
      ['init', '1858112375186215'],
    ]);
    expect(queue.at(-1)).toEqual(['track', 'PageView']);

    const scripts = document.querySelectorAll(
      'script[src="https://connect.facebook.net/en_US/fbevents.js"]',
    );
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.getAttribute('nonce')).toBe('test-nonce');
  });

  it.each(['unknown', 'refused'] as const)(
    'does not load or track without accepted consent (%s)',
    (consent) => {
      if (consent === 'unknown') window.localStorage.removeItem(META_CONSENT_STORAGE_KEY);
      else window.localStorage.setItem(META_CONSENT_STORAGE_KEY, consent);

      expect(metaPixel.initializeMetaPixel()).toBe(false);
      expect(metaPixel.trackMetaEvent('PageView')).toBe(false);
      expect(document.querySelectorAll('script[data-paidquick-meta]')).toHaveLength(0);
    },
  );

  it('does not load or track for QA sessions or admin paths', () => {
    metaPixel.setMetaPixelSessionState(true, true, 'test-nonce');
    expect(metaPixel.initializeMetaPixel()).toBe(false);
    expect(metaPixel.trackMetaEvent('PageView')).toBe(false);

    metaPixel.setMetaPixelSessionState(true, false, 'test-nonce');
    window.history.replaceState({}, '', '/admin/analytics');
    expect(metaPixel.initializeMetaPixel()).toBe(false);
    expect(metaPixel.trackMetaEvent('PageView')).toBe(false);
    expect(document.querySelectorAll('script[data-paidquick-meta]')).toHaveLength(0);
  });
});
