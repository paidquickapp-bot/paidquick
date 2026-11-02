import { describe, expect, it } from 'vitest';
import {
  calculateReminderDates,
  dueReminderKinds,
  extractDueDate,
  isReminderEnabled,
  reminderIsEligible,
  substituteReminderPlaceholders,
} from '@/lib/business/invoice-reminder-rules';

const enabled = {
  paused: false,
  threeDaysBeforeEnabled: true,
  dueDateEnabled: true,
  overdueThreeDaysEnabled: true,
  overdueSevenDaysEnabled: true,
  overdueFourteenDaysEnabled: true,
};

describe('invoice reminder rules', () => {
  it('calculates all five UTC calendar dates across month and year boundaries', () => {
    expect(calculateReminderDates('2027-01-02')).toEqual({
      before_due_3: '2026-12-30',
      due: '2027-01-02',
      overdue_3: '2027-01-05',
      overdue_7: '2027-01-09',
      overdue_14: '2027-01-16',
    });
  });

  it('rejects missing or malformed due dates', () => {
    expect(calculateReminderDates('not-a-date')).toBeNull();
    expect(extractDueDate([{ label: 'Due date', value: '2027-02-30' }])).toBeNull();
    expect(extractDueDate([{ label: 'Due date', value: '2027-02-28' }])).toBe('2027-02-28');
  });

  it('uses the New York calendar boundary by default and preserves occurrence order', () => {
    const beforeDue = new Date('2027-01-02T04:59:59.999Z');
    expect(dueReminderKinds('2027-01-02', enabled, beforeDue)).toEqual(['before_due_3']);
    expect(dueReminderKinds('2027-01-02', enabled, new Date('2027-01-02T05:00:00.000Z'))).toEqual([
      'before_due_3',
      'due',
    ]);
    expect(isReminderEnabled({ ...enabled, overdueSevenDaysEnabled: false }, 'overdue_7')).toBe(
      false,
    );
  });

  it('uses a saved owner timezone across the daylight-saving calendar boundary', () => {
    expect(
      dueReminderKinds(
        '2026-03-06',
        enabled,
        new Date('2026-03-09T03:59:59.999Z'),
        'America/New_York',
      ),
    ).not.toContain('overdue_3');
    expect(
      dueReminderKinds(
        '2026-03-06',
        enabled,
        new Date('2026-03-09T04:00:00.000Z'),
        'America/New_York',
      ),
    ).toContain('overdue_3');
    expect(
      dueReminderKinds(
        '2026-03-06',
        enabled,
        new Date('2026-03-09T04:00:00.000Z'),
        'America/Los_Angeles',
      ),
    ).not.toContain('overdue_3');
  });

  it('applies each occurrence setting independently and pauses the complete schedule', () => {
    for (const key of [
      'threeDaysBeforeEnabled',
      'dueDateEnabled',
      'overdueThreeDaysEnabled',
      'overdueSevenDaysEnabled',
      'overdueFourteenDaysEnabled',
    ] as const) {
      expect(
        dueReminderKinds(
          '2027-01-02',
          { ...enabled, [key]: false },
          new Date('2027-01-16T00:00:00Z'),
        ),
      ).not.toContain(
        {
          threeDaysBeforeEnabled: 'before_due_3',
          dueDateEnabled: 'due',
          overdueThreeDaysEnabled: 'overdue_3',
          overdueSevenDaysEnabled: 'overdue_7',
          overdueFourteenDaysEnabled: 'overdue_14',
        }[key],
      );
    }
    expect(
      dueReminderKinds(
        '2027-01-02',
        { ...enabled, paused: true },
        new Date('2027-01-16T00:00:00Z'),
      ),
    ).toEqual([]);
  });

  it('substitutes supported placeholders without interpreting unknown values', () => {
    expect(
      substituteReminderPlaceholders('Hi {{clientName}} — {{amount}} {{unknown}}', {
        clientName: 'Ada',
        amount: '$20.00',
      }),
    ).toBe('Hi Ada — $20.00 {{unknown}}');
  });

  it('stops reminders for paid, paused, incomplete, and disabled invoices', () => {
    expect(
      reminderIsEligible({
        sentAt: new Date(),
        totalCents: 1000,
        paidCents: 1000,
        paused: false,
        enabled: true,
      }),
    ).toBe(false);
    expect(
      reminderIsEligible({
        sentAt: new Date(),
        totalCents: 1000,
        paidCents: 200,
        paused: true,
        enabled: true,
      }),
    ).toBe(false);
    expect(
      reminderIsEligible({
        sentAt: null,
        totalCents: 1000,
        paidCents: 0,
        paused: false,
        enabled: true,
      }),
    ).toBe(false);
    expect(
      reminderIsEligible({
        sentAt: new Date(),
        totalCents: 1000,
        paidCents: 200,
        paused: false,
        enabled: false,
      }),
    ).toBe(false);
    expect(
      reminderIsEligible({
        sentAt: new Date(),
        totalCents: 1000,
        paidCents: 200,
        paused: false,
        enabled: true,
      }),
    ).toBe(true);
  });
});
