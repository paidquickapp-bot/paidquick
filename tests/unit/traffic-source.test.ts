// @polsia:user-owned — traffic source labels for untagged app and referrer visits.

import { describe, expect, it } from 'vitest';
import { inAppBrowserSource } from '@/lib/business/campaign-attribution';
import { buildProductEventReport, trafficSource } from '@/lib/business/product-events-report';
import { reportEventIsExcluded } from '@/lib/business/report-exclusion-rules';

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
    expect(trafficSource({ referrer: 'http://m.facebook.com/' })).toBe(
      'Facebook / Instagram (no ad tag)',
    );
    expect(trafficSource({ referrer: 'https://www.tiktok.com/' })).toBe('TikTok (no ad tag)');
    expect(trafficSource({ referrer: 'https://www.paidquickapp.com/' })).toBe('Direct / unknown');
    expect(trafficSource({ referrer: 'https://www.reddit.com/' })).toBe('Website (reddit.com)');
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

describe('email verified split', () => {
  it('counts free-invoice and account email verification separately', () => {
    const at = new Date('2026-11-03T15:00:00.000Z');
    const report = buildProductEventReport(
      [
        { eventName: 'email_verified', visitorId: null, userId: 'user-1', occurredAt: at },
        { eventName: 'email_verified', visitorId: null, userId: 'user-2', occurredAt: at },
        {
          eventName: 'email_verified',
          visitorId: 'visitor-guest',
          userId: null,
          dedupeKey: 'email_verified:visitor-guest:request-1',
          occurredAt: at,
        },
      ],
      { start: '2026-11-03', end: '2026-11-03' },
    );
    const count = (stage: string) => report.funnel.find((step) => step.stage === stage)?.count;
    expect(count('email_verified')).toBe(1);
    expect(count('account_verified')).toBe(2);
  });
});

describe('guest test-email exclusion', () => {
  it('excludes every free-invoice email step of an excluded guest request', () => {
    const context = {
      emails: new Set<string>(),
      userIds: new Set<string>(),
      visitorIds: new Set<string>(),
      guestSessionIds: new Set(['request-1']),
    };
    const event = (eventName: string, dedupeKey: string) => ({
      eventName,
      dedupeKey,
      userId: null,
      visitorId: 'visitor-unlinked',
    });
    expect(
      reportEventIsExcluded(event('email_submitted', 'email_submitted:request-1'), context),
    ).toBe(true);
    expect(
      reportEventIsExcluded(event('email_verified', 'email_verified:request-1'), context),
    ).toBe(true);
    expect(
      reportEventIsExcluded(
        event('email_verified', 'email_verified:visitor-unlinked:request-1'),
        context,
      ),
    ).toBe(true);
    expect(reportEventIsExcluded(event('pdf_delivered', 'pdf_delivered:request-1'), context)).toBe(
      true,
    );
    expect(
      reportEventIsExcluded(event('email_verified', 'email_verified:request-2'), context),
    ).toBe(false);
  });
});
