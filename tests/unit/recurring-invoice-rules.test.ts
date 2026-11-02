import { describe, expect, it } from 'vitest';
import {
  calculateDueDate,
  calculateNextIssueDate,
  dueDateOffset,
  dueOccurrences,
  invoiceNumberForSequence,
  normalizeInterval,
} from '@/lib/business/recurring-invoice-rules';

describe('recurring invoice rules', () => {
  it('clamps monthly schedules at the end of short months while preserving the anchor', () => {
    const interval = normalizeInterval({ kind: 'monthly', value: 1, unit: 'months' });
    expect(calculateNextIssueDate('2024-01-31', interval, 31)).toBe('2024-02-29');
    expect(calculateNextIssueDate('2024-02-29', interval, 31)).toBe('2024-03-31');
    expect(calculateNextIssueDate('2024-01-31', interval, 31)).toBe('2024-02-29');
  });

  it('calculates each interval kind and due-date offset', () => {
    expect(
      calculateNextIssueDate(
        '2026-01-01',
        normalizeInterval({ kind: 'weekly', value: 1, unit: 'weeks' }),
      ),
    ).toBe('2026-01-08');
    expect(
      calculateNextIssueDate(
        '2026-01-01',
        normalizeInterval({ kind: 'custom', value: 10, unit: 'days' }),
      ),
    ).toBe('2026-01-11');
    expect(
      calculateNextIssueDate(
        '2026-01-01',
        normalizeInterval({ kind: 'custom', value: 2, unit: 'weeks' }),
      ),
    ).toBe('2026-01-15');
    expect(
      calculateNextIssueDate(
        '2026-01-01',
        normalizeInterval({ kind: 'custom', value: 2, unit: 'months' }),
      ),
    ).toBe('2026-03-01');
    expect(dueDateOffset('2026-01-01', '2026-01-15')).toBe(14);
    expect(calculateDueDate('2026-01-01', 14)).toBe('2026-01-15');
  });

  it('returns bounded missed occurrences for a late run', () => {
    const interval = normalizeInterval({ kind: 'weekly', value: 1, unit: 'weeks' });
    expect(dueOccurrences('2026-01-01', interval, '2026-01-29', 1, 3)).toEqual([
      '2026-01-01',
      '2026-01-08',
      '2026-01-15',
    ]);
  });

  it('formats a stable zero-padded schedule sequence and rejects invalid input', () => {
    expect(invoiceNumberForSequence('RET', 1)).toBe('RET-001');
    expect(invoiceNumberForSequence('RET', 12)).toBe('RET-012');
    expect(() => normalizeInterval({ kind: 'custom', value: 0, unit: 'days' })).toThrow();
    expect(() => dueDateOffset('2026-01-10', '2026-01-09')).toThrow();
  });
});
