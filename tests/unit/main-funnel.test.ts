// @polsia:user-owned — the main funnel: visit -> invoice started -> PDF -> sign-up -> trial -> paid.
import { describe, expect, it } from 'vitest';
import { buildProductEventReport, type EventForReport } from '@/lib/business/product-events-report';
import { productEventReportSchema } from '@/lib/contracts/product-events';

const at = new Date('2026-11-12T12:00:00.000Z');

function event(
  eventName: EventForReport['eventName'],
  visitorId: string | null,
  extra: Partial<EventForReport> = {},
): EventForReport {
  return { eventName, visitorId, userId: null, occurredAt: at, ...extra };
}

describe('main funnel', () => {
  it('counts distinct people per step, paid = pro or converted trial, skips test and bot rows', () => {
    const report = buildProductEventReport(
      [
        event('page_view', 'v1'),
        event('page_view', 'v1'),
        event('page_view', 'v2'),
        event('page_view', 'v3'),
        event('invoice_started', 'v1'),
        event('invoice_started', 'v2'),
        event('pdf_downloaded', 'v1'),
        event('pdf_downloaded', 'v1'),
        event('signup', 'v1'),
        event('trial_started', 'v1'),
        event('trial_converted', 'v1'),
        event('pro', 'v2'),
        event('signup', 'qa', { isTestTraffic: true }),
        event('page_view', 'bot', { isBotTraffic: true }),
      ],
      { start: '2026-11-12', end: '2026-11-12' },
    );

    expect(productEventReportSchema.safeParse(report).success).toBe(true);
    expect(report.mainFunnel?.map((step) => [step.stage, step.count])).toEqual([
      ['visit', 3],
      ['invoice_started', 2],
      ['pdf_downloaded', 1],
      ['signup', 1],
      ['trial_started', 1],
      ['paid', 2],
    ]);
  });
});
