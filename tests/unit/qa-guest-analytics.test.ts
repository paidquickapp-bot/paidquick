// @polsia:user-owned — QA-guest marker keeps our own signed-out test sessions out of Event analytics.
// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createMany: vi.fn(),
  findMany: vi.fn(),
  qaFindUnique: vi.fn(),
  getReportExclusionContext: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    productEvent: { createMany: mocks.createMany, findMany: mocks.findMany },
    qaUserAccount: { findUnique: mocks.qaFindUnique },
  },
}));
vi.mock('@/lib/business/report-exclusions', () => ({
  getReportExclusionContext: mocks.getReportExclusionContext,
}));

import { GET } from '@/app/api/qa-guest/route';
import { getProductEventReport, recordProductEvent } from '@/lib/business/product-events';
import { isQaGuestFromHeaders, safeQaGuestNextPath } from '@/lib/business/qa-guest';

function event(eventName: string, visitorId: string, occurredAt: string, isTestTraffic = false) {
  return {
    eventName,
    visitorId,
    userId: null,
    dedupeKey: null,
    metadata: null,
    isTestTraffic,
    isBotTraffic: false,
    occurredAt: new Date(occurredAt),
  };
}

describe('QA-guest marker', () => {
  beforeEach(() => {
    mocks.createMany.mockReset().mockResolvedValue({ count: 1 });
    mocks.findMany.mockReset().mockResolvedValue([]);
    mocks.qaFindUnique.mockReset().mockResolvedValue(null);
    mocks.getReportExclusionContext.mockReset().mockResolvedValue({
      emails: new Set(),
      userIds: new Set(),
      visitorIds: new Set(),
      guestSessionIds: new Set(),
    });
  });

  it('reads the pq_qa cookie only when it is exactly 1', () => {
    expect(isQaGuestFromHeaders(new Headers({ cookie: 'polsia_vid=abc12345; pq_qa=1' }))).toBe(
      true,
    );
    expect(isQaGuestFromHeaders(new Headers({ cookie: 'pq_qa=1' }))).toBe(true);
    expect(isQaGuestFromHeaders(new Headers({ cookie: 'pq_qa=0' }))).toBe(false);
    expect(isQaGuestFromHeaders(new Headers({ cookie: 'xpq_qa=1' }))).toBe(false);
    expect(isQaGuestFromHeaders(new Headers())).toBe(false);
    expect(isQaGuestFromHeaders(undefined)).toBe(false);
  });

  it('only redirects to same-site paths', () => {
    expect(safeQaGuestNextPath('/invoice?lang=es')).toBe('/invoice?lang=es');
    expect(safeQaGuestNextPath('//evil.example')).toBe('/invoice');
    expect(safeQaGuestNextPath('https://evil.example')).toBe('/invoice');
    expect(safeQaGuestNextPath('/\\evil.example')).toBe('/invoice');
    expect(safeQaGuestNextPath(null)).toBe('/invoice');
  });

  it('sets the cookie and goes to next; off clears it', () => {
    const on = GET(new Request('https://www.paidquickapp.com/api/qa-guest?next=/es'));
    expect(on.status).toBe(303);
    expect(on.headers.get('location')).toBe('/es');
    expect(on.headers.get('set-cookie')).toContain('pq_qa=1; Path=/; Max-Age=31536000');

    const off = GET(new Request('https://www.paidquickapp.com/api/qa-guest?off=1&next=//x.test'));
    expect(off.headers.get('location')).toBe('/invoice');
    expect(off.headers.get('set-cookie')).toContain('pq_qa=; Path=/; Max-Age=0');
  });

  it('never sends the browser to the internal proxy origin', () => {
    const res = GET(new Request('https://localhost:8080/api/qa-guest?next=/invoice'));
    expect(res.headers.get('location')).toBe('/invoice');
    expect(res.headers.get('location')).not.toContain('localhost');
  });

  it('stores a QA-guest event as test traffic', async () => {
    await recordProductEvent({ event: 'pdf_downloaded', visitorId: 'visitor_qa_1234' }, undefined, {
      qaGuest: true,
    });
    expect(mocks.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ visitorId: 'visitor_qa_1234', isTestTraffic: true }),
      }),
    );
  });

  it('keeps normal guest events as real traffic', async () => {
    await recordProductEvent({ event: 'pdf_downloaded', visitorId: 'visitor_real_1234' });
    expect(mocks.createMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ isTestTraffic: false }) }),
    );
  });

  it('leaves every event of a QA visitor out of the report, including server-side ones', async () => {
    mocks.findMany.mockResolvedValue([
      event('page_view', 'visitor_qa_1234', '2026-11-20T15:00:00.000Z', true),
      event('pdf_generated', 'visitor_qa_1234', '2026-11-20T15:01:00.000Z'),
      event('pdf_generated', 'visitor_real_1234', '2026-11-20T15:02:00.000Z'),
      event('signup_prompt_shown', 'visitor_real_1234', '2026-11-20T15:02:05.000Z'),
    ]);
    const report = await getProductEventReport({ start: '2026-11-20', end: '2026-11-20' });
    const day = report.daily.find((row) => row.date === '2026-11-20');
    expect(day?.counts.pdf_generated).toBe(1);
    expect(day?.counts.page_view).toBe(0);
    expect(day?.counts.signup_prompt_shown).toBe(1);
  });
});
