import { describe, expect, it } from 'vitest';
import {
  canBuyAnotherProYear,
  getProTrialPeriodDays,
  getProYearlyRenewalAccessWindow,
  isHolidayDealAvailable,
  isWithinProRenewalReminderWindow,
  PRO_DAY_MS,
} from '@/lib/business/pro';
import {
  proHolidayAnnualRenewalEmail,
  proTrialEndedEmail,
  proTrialTwoDaysLeftEmail,
} from '@/lib/email/templates';

describe('PaidQuick Pro checkout timing', () => {
  it('no longer has a pricing cutoff', () => {
    expect(isHolidayDealAvailable(new Date('2027-01-01T05:00:00.000Z'))).toBe(true);
    expect(isHolidayDealAvailable(new Date('2030-06-01T00:00:00.000Z'))).toBe(true);
  });

  it('opens the next prepaid year 30 days before the current one ends', () => {
    const endsAt = new Date('2027-10-30T12:00:00.000Z');
    expect(canBuyAnotherProYear(endsAt, new Date(endsAt.getTime() - 31 * PRO_DAY_MS))).toBe(false);
    expect(canBuyAnotherProYear(endsAt, new Date(endsAt.getTime() - 30 * PRO_DAY_MS))).toBe(true);
    expect(canBuyAnotherProYear(endsAt, new Date(endsAt.getTime() + PRO_DAY_MS))).toBe(true);
  });

  it('extends a prepaid year from the later of payment time and the current end date', () => {
    const current = {
      accessStartsAt: new Date('2026-10-30T12:00:00.000Z'),
      accessEndsAt: new Date('2027-10-30T12:00:00.000Z'),
    };
    expect(getProYearlyRenewalAccessWindow(current, new Date('2027-10-10T08:00:00.000Z'))).toEqual({
      accessStartsAt: current.accessStartsAt,
      accessEndsAt: new Date('2028-10-30T12:00:00.000Z'),
    });
    const lapsedPayment = new Date('2028-02-29T09:30:00.000Z');
    expect(getProYearlyRenewalAccessWindow(current, lapsedPayment)).toEqual({
      accessStartsAt: lapsedPayment,
      accessEndsAt: new Date('2029-02-28T09:30:00.000Z'),
    });
  });

  it('rounds remaining app trial time up so Stripe never bills before its original end', () => {
    const now = new Date('2026-10-26T12:00:00.000Z');
    expect(getProTrialPeriodDays(new Date(now.getTime() + 7 * PRO_DAY_MS), now)).toBe(7);
    expect(getProTrialPeriodDays(new Date(now.getTime() + 1), now)).toBe(1);
    expect(getProTrialPeriodDays(new Date(now.getTime() - 1), now)).toBeNull();
  });

  it('selects one daily scan window between six and seven days before renewal', () => {
    const now = new Date('2026-10-26T12:00:00.000Z');
    expect(isWithinProRenewalReminderWindow(new Date(now.getTime() + 7 * PRO_DAY_MS), now)).toBe(
      true,
    );
    expect(isWithinProRenewalReminderWindow(new Date(now.getTime() + 6.5 * PRO_DAY_MS), now)).toBe(
      true,
    );
    expect(isWithinProRenewalReminderWindow(new Date(now.getTime() + 6 * PRO_DAY_MS), now)).toBe(
      false,
    );
    expect(
      isWithinProRenewalReminderWindow(new Date(now.getTime() + 7 * PRO_DAY_MS + 1), now),
    ).toBe(false);
  });

  it('links day-five and day-seven trial emails to the plan-choice page', () => {
    const dayFive = proTrialTwoDaysLeftEmail({ endsAt: new Date('2026-11-02T12:00:00.000Z') });
    const daySeven = proTrialEndedEmail();

    expect(dayFive.html).toContain('https://www.paidquickapp.com/upgrade');
    expect(daySeven.html).toContain('https://www.paidquickapp.com/upgrade');
  });

  it('states the prepaid year ends without auto-renewal and offers both permanent plans', () => {
    const email = proHolidayAnnualRenewalEmail({ renewalAt: new Date('2027-10-26T12:00:00.000Z') });

    expect(email.subject).toContain('7 days');
    expect(email.html).toContain('does not renew automatically');
    expect(email.html).toContain(
      'To keep Pro, buy another year for $39 (paid once, no auto-renew) or switch to $5/month.',
    );
    expect(email.html).toContain('https://www.paidquickapp.com/pro');
  });
});
