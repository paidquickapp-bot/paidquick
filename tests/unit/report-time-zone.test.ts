// @polsia:user-owned — Event analytics counts days in Eastern time.
import { describe, expect, it } from 'vitest';
import { buildProductEventReport } from '@/lib/business/product-events-report';
import { addDaysToDateKey, easternDateKey, easternDayStart } from '@/lib/business/report-time-zone';

describe('Eastern-time report days', () => {
  it('puts an 8 PM ET event on that ET day, not the next UTC day', () => {
    expect(easternDateKey(new Date('2026-11-16T01:00:00.000Z'))).toBe('2026-11-15');
    expect(easternDateKey(new Date('2026-11-16T05:00:00.000Z'))).toBe('2026-11-16');
  });

  it('starts ET days at the right instant in winter and summer', () => {
    expect(easternDayStart('2026-11-16').toISOString()).toBe('2026-11-16T05:00:00.000Z');
    expect(easternDayStart('2026-07-04').toISOString()).toBe('2026-07-04T04:00:00.000Z');
    // DST ends Sun Nov 1, 2026 (the day still starts at EDT midnight).
    expect(easternDayStart('2026-11-01').toISOString()).toBe('2026-11-01T04:00:00.000Z');
    expect(easternDayStart('2026-11-02').toISOString()).toBe('2026-11-02T05:00:00.000Z');
  });

  it('adds calendar days across month ends', () => {
    expect(addDaysToDateKey('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDaysToDateKey('2026-11-01', -1)).toBe('2026-10-31');
  });

  it('buckets the daily report by ET day', () => {
    const report = buildProductEventReport(
      [
        {
          eventName: 'pdf_downloaded',
          visitorId: 'v1',
          userId: null,
          occurredAt: new Date('2026-11-16T01:30:00.000Z'), // 8:30 PM ET Nov 15
        },
      ],
      { start: '2026-11-15', end: '2026-11-16' },
    );
    expect(report.range).toEqual({
      from: '2026-11-15',
      to: '2026-11-16',
      timeZone: 'America/New_York',
    });
    expect(report.daily.find((day) => day.date === '2026-11-15')?.counts.pdf_downloaded).toBe(1);
    expect(report.daily.find((day) => day.date === '2026-11-16')?.counts.pdf_downloaded).toBe(0);
  });
});
