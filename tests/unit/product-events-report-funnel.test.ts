// @polsia:user-owned — the admin funnel covers landing -> invoice -> PDF -> signup -> trial -> paid.
import { describe, expect, it } from 'vitest';
import { buildProductEventReport, type EventForReport } from '@/lib/business/product-events-report';
import { productEventReportSchema } from '@/lib/contracts/product-events';

const at = new Date('2026-10-30T12:00:00.000Z');

function event(eventName: EventForReport['eventName'], visitorId: string): EventForReport {
  return { eventName, visitorId, userId: null, occurredAt: at };
}

describe('product funnel report', () => {
  it('reports every ad funnel step and passes the dashboard contract', () => {
    const report = buildProductEventReport(
      [
        event('page_view', 'v1'),
        event('page_view', 'v2'),
        event('page_view', 'v3'),
        event('invoice_started', 'v1'),
        event('invoice_started', 'v2'),
        event('pdf_downloaded', 'v1'),
        event('pdf_downloaded', 'v2'),
        event('signup', 'v1'),
        event('trial_started', 'v1'),
      ],
      { start: '2026-10-30', end: '2026-10-30' },
    );

    // The admin dashboard parses the response with this schema; a stage/length mismatch
    // makes the whole funnel show "Analytics unavailable".
    const parsed = productEventReportSchema.parse(report);
    const counts = Object.fromEntries(parsed.funnel.map((step) => [step.stage, step.count]));
    expect(counts).toMatchObject({
      visit: 3,
      invoice_started: 2,
      pdf_downloaded: 2,
      signup: 1,
      trial_started: 1,
      pro: 0,
    });
    const stages = parsed.funnel.map((step) => step.stage);
    expect(stages.indexOf('signup')).toBeLessThan(stages.indexOf('trial_started'));
    expect(stages.indexOf('trial_started')).toBeLessThan(stages.indexOf('pro'));
  });
});

describe('page report', () => {
  it('splits English and Spanish pages and attributes sources', async () => {
    const {
      buildProductEventReport: build,
      trafficSource,
      normalizeLandingPath,
    } = await import('@/lib/business/product-events-report');
    const at = new Date('2026-11-01T12:00:00Z');
    const view = (
      visitorId: string,
      landing_path: string,
      extra: Record<string, unknown> = {},
    ) => ({
      eventName: 'page_view' as const,
      visitorId,
      userId: null,
      metadata: { landing_path, ...extra },
      occurredAt: at,
    });
    const report = build(
      [
        view('v1', '/es/refiere', { fbclid: 'abc' }),
        view('v1', '/es'),
        view('v2', '/ES/Refiere/'),
        view('v3', '/invoice', { source: 'tiktok', attribution_verified: true }),
        view('v4', '/r/williamtvpr'),
      ],
      { start: '2026-11-01', end: '2026-11-01' },
    );
    expect(report.pages?.languages).toEqual({
      es: { views: 3, visitors: 2 },
      en: { views: 2, visitors: 2 },
    });
    expect(report.pages?.top[0]).toEqual({
      path: '/es/refiere',
      language: 'es',
      views: 2,
      visitors: 2,
    });
    expect(report.pages?.top.map((page) => page.path)).toContain('/r/…');
    const facebook = report.pages?.sources.find(
      (source) => source.source === 'Facebook / Instagram',
    );
    expect(facebook).toMatchObject({ visitors: 1, spanishVisitors: 1 });
    expect(trafficSource({ utm_source: 'google' })).toBe('Google (other)');
    expect(trafficSource({})).toBe('Direct / unknown');
    expect(normalizeLandingPath('https://x')).toBeNull();
  });
});
