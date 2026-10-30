import { describe, expect, it } from 'vitest';
import {
  proHolidayAnnualRenewalEmail,
  proTrialEndedEmail,
  proTrialTwoDaysLeftEmail,
} from '@/lib/email/templates';
import {
  getHomeProPricingCopy,
  getProTrialPeriodDays,
  HOLIDAY_ANNUAL_BUTTON_LABEL,
  HOLIDAY_ANNUAL_COPY,
  HOLIDAY_DEAL_CUTOFF_UTC,
  isHolidayDealAvailable,
  isWithinProRenewalReminderWindow,
  PRO_DAY_MS,
} from '@/lib/business/pro';

describe('PaidQuick Pro checkout timing', () => {
  it('shows the Holiday Deal card through the exact ET cutoff, then restores regular wording', () => {
    const beforeCutoff = getHomeProPricingCopy(new Date(HOLIDAY_DEAL_CUTOFF_UTC - 1));
    expect(beforeCutoff).toEqual({
      holidayDealAvailable: true,
      label: 'HOLIDAY DEAL',
      amount: '$5',
      period: '/month',
      lifetimeCopy: 'locked in for life',
      offerLine:
        '$39 one-time for your first year. Renew at $90/year only if you choose. No auto-renewal.',
      trialLine:
        'Start with a 7-day free trial, no card needed. The Holiday monthly subscription and the $39 one-time annual purchase are separate choices.',
      smallPrint: 'Regular $9/month or $90/year.',
    });
    expect(`${beforeCutoff.amount}${beforeCutoff.period}`).toBe('$5/month');

    const atCutoff = getHomeProPricingCopy(new Date(HOLIDAY_DEAL_CUTOFF_UTC));
    expect(atCutoff).toEqual({
      holidayDealAvailable: false,
      label: '7-DAY FREE TRIAL',
      amount: '$9',
      period: '/month',
      lifetimeCopy: null,
      offerLine: null,
      trialLine:
        'Start with a 7-day free trial, no card needed. After your trial, choose $9/month or $90/year to continue.',
      smallPrint: null,
    });
    expect(`${atCutoff.amount}${atCutoff.period}`).toBe('$9/month');
    expect(getHomeProPricingCopy(new Date(HOLIDAY_DEAL_CUTOFF_UTC + 1))).toEqual(atCutoff);
  });

  it('keeps Holiday Deal choices through the ET cutoff and hides them at the cutoff', () => {
    expect(new Date(HOLIDAY_DEAL_CUTOFF_UTC).toISOString()).toBe('2027-01-01T05:00:00.000Z');
    expect(isHolidayDealAvailable(new Date(HOLIDAY_DEAL_CUTOFF_UTC - 1))).toBe(true);
    expect(isHolidayDealAvailable(new Date(HOLIDAY_DEAL_CUTOFF_UTC))).toBe(false);
    expect(isHolidayDealAvailable(new Date(HOLIDAY_DEAL_CUTOFF_UTC + 1))).toBe(false);
  });

  it('uses the requested one-time annual offer wording and purchase button label', () => {
    expect(HOLIDAY_ANNUAL_COPY).toBe(
      '$39 one-time for your first year. Renew at $90/year only if you choose. No auto-renewal.',
    );
    expect(HOLIDAY_ANNUAL_BUTTON_LABEL).toBe('Choose Holiday Deal - $39 for 1 year');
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
    expect(
      isWithinProRenewalReminderWindow(new Date(now.getTime() + 6.5 * PRO_DAY_MS), now),
    ).toBe(true);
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

  it('states Holiday one-time access ends without auto-renewal and links to plan choices', () => {
    const email = proHolidayAnnualRenewalEmail({ renewalAt: new Date('2027-10-26T12:00:00.000Z') });

    expect(email.subject).toContain('7 days');
    expect(email.html).toContain('does not renew automatically');
    expect(email.html).toContain('If you choose to continue after that date, the regular Pro subscription is $90/year.');
    expect(email.html).toContain('https://www.paidquickapp.com/pro');
  });
});
