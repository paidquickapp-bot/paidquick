// @polsia:user-owned — traffic source labels for untagged app and referrer visits.

import { describe, expect, it } from 'vitest';
import { inAppBrowserSource } from '@/lib/business/campaign-attribution';
import { buildProductEventReport, trafficSource } from '@/lib/business/product-events-report';

describe('in-app browser detection', () => {
  it('recognizes TikTok, Instagram and Facebook in-app browsers', () => {
    expect(
      inAppBrowserSource(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 musical_ly_32.5.0 BytedanceWebview/d8a21c6',
      ),
    ).toBe('app:tiktok');
    expect(inAppBrowserSource('Mozilla/5.0 (iPhone) Instagram 300.0.0')).toBe('app:instagram');
    expect(inAppBrowserSource('Mozilla/5.0 (iPhone) [FBAN/FBIOS;FBAV/450.0]')).toBe('app:facebook');
    expect(inAppBrowserSource('Mozilla/5.0 (Macintosh) Safari/605.1.15')).toBeUndefined();
  });
});

describe('trafficSource fallbacks', () => {
  it('keeps click ids first', () => {
    expect(trafficSource({ ttclid: 'abc', referrer: 'app:facebook' })).toBe('TikTok');
    expect(trafficSource({ gclid: 'abc' })).toBe('Google Ads');
  });

  it('labels untagged app and referrer visits', () => {
    expect(trafficSource({ referrer: 'app:tiktok' })).toBe('TikTok (no ad tag)');
    expect(trafficSource({ referrer: 'www.tiktok.com' })).toBe('TikTok (no ad tag)');
    expect(trafficSource({ referrer: 'app:facebook' })).toBe('Facebook / Instagram (no ad tag)');
    expect(trafficSource({ referrer: 'l.facebook.com' })).toBe('Facebook / Instagram (no ad tag)');
    expect(trafficSource({ referrer: 'www.google.com' })).toBe('Google search');
    expect(trafficSource({})).toBe('Direct / unknown');
  });
});

describe('visitors from session starts', () => {
  it('counts a visitor whose page view never arrived, under the session source', () => {
    const at = new Date('2026-11-03T15:00:00.000Z');
    const report = buildProductEventReport(
      [
        {
          eventName: 'visitor_session_started',
          visitorId: 'v1',
          userId: null,
          metadata: { referrer: 'app:tiktok' },
          occurredAt: at,
        },
        {
          eventName: 'visitor_session_started',
          visitorId: 'v2',
          userId: null,
          occurredAt: at,
        },
        {
          eventName: 'page_view',
          visitorId: 'v2',
          userId: null,
          metadata: { landing_path: '/' },
          occurredAt: at,
        },
      ],
      { start: '2026-11-03', end: '2026-11-03' },
    );
    expect(report.funnel.find((step) => step.stage === 'visit')?.count).toBe(2);
    const tiktok = report.pages?.sources.find((row) => row.source === 'TikTok (no ad tag)');
    expect(tiktok).toMatchObject({ visitors: 1, views: 0 });
    const direct = report.pages?.sources.find((row) => row.source === 'Direct / unknown');
    expect(direct).toMatchObject({ visitors: 1, views: 1 });
  });
});
