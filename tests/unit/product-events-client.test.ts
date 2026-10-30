// @polsia:user-owned — browser telemetry attribution and fail-open coverage.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiFetch = vi.hoisted(() => vi.fn());

function createStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear() {
      values.clear();
    },
    getItem(key) {
      return values.get(key) ?? null;
    },
    key(index) {
      return [...values.keys()][index] ?? null;
    },
    removeItem(key) {
      values.delete(key);
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
  };
}

vi.mock('@/lib/api-client', () => ({ apiFetch }));

import { trackPageView } from '@/lib/business/product-events-client';

describe('browser product-event attribution', () => {
  beforeEach(() => {
    apiFetch.mockReset();
    apiFetch.mockResolvedValue({ accepted: true, event: 'page_view' });
    Object.defineProperty(window, 'localStorage', { configurable: true, value: createStorage() });
    Object.defineProperty(window, 'sessionStorage', { configurable: true, value: createStorage() });
    window.history.replaceState({}, '', '/invoice?utm_source=newsletter');
    Object.defineProperty(document, 'referrer', {
      configurable: true,
      value: 'https://newsletter.example/source?visitor=private',
    });
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      value: { randomUUID: () => 'visitor_12345678' },
    });
  });

  it('persists the landing path and visitor cookie without inferring campaign source', async () => {
    trackPageView();
    await Promise.resolve();
    await Promise.resolve();

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/product-events',
      expect.objectContaining({ method: 'POST', schema: expect.anything() }),
    );
    const body = JSON.parse(apiFetch.mock.calls[0]?.[1].body as string) as {
      event: string;
      visitorId: string;
      dedupeHint: string;
      metadata: Record<string, string>;
    };
    expect(body).toMatchObject({
      event: 'page_view',
      visitorId: 'visitor_12345678',
      metadata: {
        landing_path: '/invoice',
      },
    });
    expect(body.dedupeHint).toContain('invoice');
    expect(document.cookie).toContain('polsia_vid=visitor_12345678');
  });

  it('does not treat the /tiktok path as campaign attribution', async () => {
    window.history.replaceState({}, '', '/tiktok');

    trackPageView();
    await Promise.resolve();
    await Promise.resolve();

    const body = JSON.parse(apiFetch.mock.calls[0]?.[1].body as string) as {
      metadata: Record<string, string>;
    };
    expect(body.metadata).toEqual({ landing_path: '/tiktok' });
  });
});
