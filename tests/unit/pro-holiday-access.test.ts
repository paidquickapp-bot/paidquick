import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ sendAcceptedEmail: vi.fn() }));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/email/delivery', () => ({ sendAcceptedEmail: mocks.sendAcceptedEmail }));

import {
  getHolidayAnnualAccessWindow,
  getProStatusDisclosure,
  isHolidayAnnualAccessActive,
  isWithinHolidayAnnualReminderWindow,
  PRO_DAY_MS,
} from '@/lib/business/pro';
import { sendHolidayAnnualAccessReminder } from '@/lib/business/pro-holiday-access-reminder-delivery';

describe('Holiday annual one-time entitlement', () => {
  it('starts a 12-month access window at purchase when there is no active trial', () => {
    const paidAt = new Date('2026-10-27T08:15:00.000Z');
    const access = getHolidayAnnualAccessWindow(paidAt);

    expect(access.accessStartsAt.toISOString()).toBe('2026-10-27T08:15:00.000Z');
    expect(access.accessEndsAt.toISOString()).toBe('2027-10-27T08:15:00.000Z');
  });

  it('preserves an active trial and starts the full year at its original end', () => {
    const paidAt = new Date('2026-10-27T08:15:00.000Z');
    const trial = {
      startedAt: new Date('2026-10-20T08:15:00.000Z'),
      endsAt: new Date('2026-10-30T08:15:00.000Z'),
    };
    const access = getHolidayAnnualAccessWindow(paidAt, trial);

    expect(access.accessStartsAt.toISOString()).toBe('2026-10-30T08:15:00.000Z');
    expect(access.accessEndsAt.toISOString()).toBe('2027-10-30T08:15:00.000Z');
  });

  it('ends access at the stored Pro end date and reports that date in the dashboard disclosure', () => {
    const access = getHolidayAnnualAccessWindow(new Date('2026-10-27T08:15:00.000Z'));

    expect(
      isHolidayAnnualAccessActive(access.accessStartsAt, access.accessEndsAt, access.accessEndsAt),
    ).toBe(false);
    expect(
      isHolidayAnnualAccessActive(
        access.accessStartsAt,
        access.accessEndsAt,
        new Date(access.accessEndsAt.getTime() - 1),
      ),
    ).toBe(true);
    expect(getProStatusDisclosure('one_time', access.accessEndsAt.toISOString())).toBe(
      'Your prepaid Pro year ends Oct 27, 2027. It does not renew automatically.',
    );
  });

  it('selects controlled 30-day and 7-day reminder windows', () => {
    const now = new Date('2026-10-27T08:00:00.000Z');
    expect(
      isWithinHolidayAnnualReminderWindow(new Date(now.getTime() + 30 * PRO_DAY_MS), 30, now),
    ).toBe(true);
    expect(
      isWithinHolidayAnnualReminderWindow(new Date(now.getTime() + 7 * PRO_DAY_MS), 7, now),
    ).toBe(true);
    expect(
      isWithinHolidayAnnualReminderWindow(new Date(now.getTime() + 31 * PRO_DAY_MS), 30, now),
    ).toBe(false);
    expect(
      isWithinHolidayAnnualReminderWindow(new Date(now.getTime() + 8 * PRO_DAY_MS), 7, now),
    ).toBe(false);
  });
});

describe('Holiday annual reminder email delivery', () => {
  beforeEach(() => {
    mocks.sendAcceptedEmail.mockReset().mockResolvedValue(undefined);
  });

  it.each([30, 7] as const)(
    'delivers the %i-day email with the end date and regular checkout',
    async (days) => {
      const accessEndsAt = new Date('2027-10-27T08:15:00.000Z');

      await sendHolidayAnnualAccessReminder({
        to: 'buyer@example.test',
        accessEndsAt,
        daysBeforeEnd: days,
      });

      expect(mocks.sendAcceptedEmail).toHaveBeenCalledOnce();
      const email = mocks.sendAcceptedEmail.mock.calls[0]?.[0];
      expect(email).toMatchObject({
        to: 'buyer@example.test',
        subject: `Your PaidQuick Pro access ends in ${days} days`,
      });
      expect(email.text).toContain('Oct 27, 2027');
      expect(email.text).toContain('This reminder does not charge you.');
      expect(email.text).toContain(
        'https://www.paidquickapp.com/pro?plan=annual&continuation=renew',
      );
    },
  );
});
