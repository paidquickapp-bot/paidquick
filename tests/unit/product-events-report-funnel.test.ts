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
