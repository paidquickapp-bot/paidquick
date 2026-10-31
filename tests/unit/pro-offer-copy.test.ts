import { describe, expect, it } from 'vitest';
import {
  getHomeProPricingCopy,
  getPublicProPricingSummary,
  PRO_PLANS,
  PRO_TRIAL_TERMS,
  PRO_YEARLY_COPY,
  PRO_YEARLY_SAVINGS_PERCENT,
} from '@/lib/business/pro';
import {
  proHolidayAnnualAccessReminderEmail,
  proHolidayAnnualRenewalEmail,
  proTrialEndedEmail,
  proTrialTwoDaysLeftEmail,
} from '@/lib/email/templates';

const retiredCopy = [
  /holiday/i,
  /locked in for life/i,
  /locked for life/i,
  /Dec 31/i,
  /\$9\/month/,
  /\$90/,
  /regular (subscription )?price/i,
];

describe('Permanent Pro pricing copy', () => {
  it('prices monthly at $5 and the prepaid year at $39 with a 35% saving', () => {
    expect(PRO_PLANS.monthly).toMatchObject({ amountUsd: 5, priceLabel: '$5/month' });
    expect(PRO_PLANS.annual).toMatchObject({
      amountUsd: 39,
      priceLabel: '$39/year',
      billing: 'one_time',
      savingsLabel: 'Save 35% vs monthly',
    });
    expect(PRO_YEARLY_SAVINGS_PERCENT).toBe(35);
    expect(PRO_YEARLY_COPY).toContain('$39/year — save 35% vs monthly');
    expect(PRO_YEARLY_COPY).toContain('No auto-renew');
  });

  it('shows $5/month on the home card with the yearly option and the free trial', () => {
    const pricing = getHomeProPricingCopy();
    expect(`${pricing.amount}${pricing.period}`).toBe('$5/month');
    expect(pricing.offerLine).toContain('$39/year');
    expect(pricing.offerLine).toContain('save 35%');
    expect(pricing.trialLine).toContain('7-day free trial, no card needed');
  });

  it('keeps public summaries and customer emails free of the retired Holiday Deal pricing', () => {
    const texts = [
      getPublicProPricingSummary(),
      PRO_TRIAL_TERMS,
      proTrialTwoDaysLeftEmail({ endsAt: new Date('2026-11-02T05:00:00.000Z') }).text ?? '',
      proTrialEndedEmail().text ?? '',
      proHolidayAnnualRenewalEmail({ renewalAt: new Date('2027-10-26T12:00:00.000Z') }).text ?? '',
      proHolidayAnnualAccessReminderEmail({
        accessEndsAt: new Date('2027-10-26T12:00:00.000Z'),
        daysBeforeEnd: 30,
      }).text ?? '',
    ];

    for (const text of texts) {
      expect(text).toContain('$5/month');
      expect(text).toContain('$39');
      for (const pattern of retiredCopy) expect(text).not.toMatch(pattern);
    }
  });
});
