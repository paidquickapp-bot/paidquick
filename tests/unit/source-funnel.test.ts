// @polsia:user-owned — first-touch "Funnel by source" table in Admin > Event analytics.

import { describe, expect, it } from 'vitest';
import {
  buildProductEventReport,
  buildSourceFunnel,
  type EventForReport,
  firstTouchByPerson,
} from '@/lib/business/product-events-report';

const at = (iso: string) => new Date(iso);

function ev(partial: Partial<EventForReport> & Pick<EventForReport, 'eventName'>): EventForReport {
  return {
    visitorId: null,
    userId: null,
    occurredAt: at('2026-11-20T15:00:00Z'),
    ...partial,
  };
}

describe('buildSourceFunnel', () => {
  it('counts each person once, in the first known source, with utm tags', () => {
    const tagged = { utm_source: 'facebook', utm_medium: 'group', utm_campaign: 'fbgroup' };
    const rows = buildSourceFunnel([
      // A: Facebook group link, then starts an invoice, downloads, signs up, trial (server, no visitor)
      ev({ eventName: 'visitor_session_started', visitorId: 'visitorA1', metadata: tagged }),
      ev({
        eventName: 'page_view',
        visitorId: 'visitorA1',
        metadata: { ...tagged, landing_path: '/invoice' },
      }),
      ev({ eventName: 'invoice_started', visitorId: 'visitorA1', metadata: tagged }),
      ev({ eventName: 'pdf_downloaded', visitorId: 'visitorA1' }),
      ev({ eventName: 'signup', visitorId: 'visitorA1', userId: 'user-a', metadata: tagged }),
      ev({ eventName: 'trial_started', userId: 'user-a', occurredAt: at('2026-11-21T10:00:00Z') }),
      // B: direct first, then a Google organic visit later -> Google organic search
      ev({
        eventName: 'page_view',
        visitorId: 'visitorB1',
        occurredAt: at('2026-11-19T10:00:00Z'),
      }),
      ev({
        eventName: 'page_view',
        visitorId: 'visitorB1',
        metadata: { referrer: 'www.google.com' },
      }),
      // C: Spanish trades link
      ev({
        eventName: 'page_view',
        visitorId: 'visitorC1',
        metadata: {
          utm_source: 'facebook',
          utm_medium: 'post',
          utm_campaign: 'es-trades-limpieza',
        },
      }),
      ev({ eventName: 'pdf_downloaded', visitorId: 'visitorC1' }),
      // D: never any source
      ev({ eventName: 'page_view', visitorId: 'visitorD1' }),
    ]);

    const fbGroup = rows.find((row) => row.utmCampaign === 'fbgroup');
    expect(fbGroup).toEqual({
      source: 'Facebook / Instagram',
      utmSource: 'facebook',
      utmMedium: 'group',
      utmCampaign: 'fbgroup',
      visitors: 1,
      invoiceStarted: 1,
      pdfDownloaded: 1,
      signups: 1,
      trials: 1,
    });
    expect(rows.find((row) => row.utmCampaign === 'es-trades-limpieza')).toMatchObject({
      visitors: 1,
      pdfDownloaded: 1,
      signups: 0,
    });
    expect(rows.find((row) => row.source === 'Google organic search')).toMatchObject({
      visitors: 1,
      utmSource: null,
    });
    expect(rows.find((row) => row.source === 'Direct / unknown')).toMatchObject({ visitors: 1 });
    // Every person in exactly one row.
    expect(rows.reduce((total, row) => total + row.visitors, 0)).toBe(4);
    // Rows with sign-ups come first.
    expect(rows[0]?.utmCampaign).toBe('fbgroup');
  });

  it('keeps separate rows per utm_campaign and lowercases tags', () => {
    const rows = buildSourceFunnel([
      ev({
        eventName: 'page_view',
        visitorId: 'visitorE1',
        metadata: { utm_source: 'LinkedIn', utm_campaign: 'pq-1' },
      }),
      ev({
        eventName: 'page_view',
        visitorId: 'visitorF1',
        metadata: { utm_source: 'linkedin', utm_campaign: 'pq-2' },
      }),
      ev({
        eventName: 'page_view',
        visitorId: 'visitorG1',
        metadata: { utm_source: 'linkedin', utm_campaign: 'pq-1' },
      }),
    ]);
    expect(rows).toHaveLength(2);
    expect(rows.find((row) => row.utmCampaign === 'pq-1')).toMatchObject({
      source: 'Other (linkedin)',
      utmSource: 'linkedin',
      visitors: 2,
    });
  });

  it('labels Google Ads clicks (gclid / gbraid) as Google Ads', () => {
    const rows = buildSourceFunnel([
      ev({
        eventName: 'page_view',
        visitorId: 'visitorH1',
        metadata: { gbraid: 'x', referrer: 'www.google.com' },
      }),
      ev({
        eventName: 'signup',
        visitorId: 'visitorH1',
        userId: 'user-h',
        metadata: { gbraid: 'x' },
      }),
    ]);
    expect(rows).toEqual([
      expect.objectContaining({ source: 'Google Ads', visitors: 1, signups: 1 }),
    ]);
  });
});

describe('firstTouchByPerson', () => {
  it('joins an account-only event to the browser that signed up', () => {
    const events = [
      ev({ eventName: 'page_view', visitorId: 'visitorJ1', metadata: { referrer: 'app:tiktok' } }),
      ev({ eventName: 'signup', visitorId: 'visitorJ1', userId: 'user-j' }),
    ];
    const { personOf, touches } = firstTouchByPerson(events);
    const person = personOf({
      eventName: 'signup',
      visitorId: null,
      userId: 'user-j',
      metadata: null,
      occurredAt: new Date(0),
    });
    expect(person).toBe('visitor:visitorJ1');
    expect(touches.get(person as string)?.source).toBe('TikTok (no ad tag)');
  });
});

describe('report includes sourceFunnel', () => {
  it('drops test and bot traffic before building rows', () => {
    const report = buildProductEventReport(
      [
        ev({ eventName: 'page_view', visitorId: 'visitorK1', metadata: { utm_source: 'email' } }),
        ev({
          eventName: 'page_view',
          visitorId: 'visitorL1',
          isTestTraffic: true,
          metadata: { utm_source: 'qa' },
        }),
        ev({ eventName: 'page_view', visitorId: 'visitorM1', isBotTraffic: true }),
      ],
      { start: '2026-11-20', end: '2026-11-20' },
    );
    expect(report.sourceFunnel).toEqual([
      expect.objectContaining({ source: 'Other (email)', utmSource: 'email', visitors: 1 }),
    ]);
  });
});
