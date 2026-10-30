import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getHomeProPricingCopy,
  getPublicProPricingSummary,
  HOLIDAY_ANNUAL_COPY,
  HOLIDAY_DEAL_COPY,
  HOLIDAY_DEAL_CUTOFF_UTC,
} from '@/lib/business/pro';
import { getComparisonContent } from '@/lib/comparison/content';
import { proTrialEndedEmail, proTrialTwoDaysLeftEmail } from '@/lib/email/templates';

const firstYearFollowedByMonthly = /\$39 one-time.{0,120}then\s+\$5\/month/i;

describe('Holiday annual offer copy', () => {
  afterEach(() => vi.useRealTimers());

  it('shows the exact annual terms beneath the Holiday price and separates the monthly option', () => {
    const pricing = getHomeProPricingCopy(new Date(HOLIDAY_DEAL_CUTOFF_UTC - 1));

    expect(pricing.offerLine).toBe(HOLIDAY_ANNUAL_COPY);
    expect(pricing.trialLine).toContain('separate choices');
    expect(pricing.trialLine).not.toMatch(firstYearFollowedByMonthly);
  });

  it('keeps public pricing pages and trial emails clear that the two Holiday offers are separate', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(HOLIDAY_DEAL_CUTOFF_UTC - 1));
    const comparison = getComparisonContent(true);
    const customerEmails = [
      proTrialTwoDaysLeftEmail({ endsAt: new Date('2026-12-31T05:00:00.000Z') }).text,
      proTrialEndedEmail().text,
    ];

    expect(getPublicProPricingSummary()).toContain(HOLIDAY_ANNUAL_COPY);
    expect(comparison.groups[0]?.rows[0]?.values.paidquick).toContain(HOLIDAY_ANNUAL_COPY);
    expect(comparison.cta?.description).toContain('separate');
    expect(HOLIDAY_DEAL_COPY).toContain('two separate Holiday options');
    for (const text of [...customerEmails, HOLIDAY_DEAL_COPY, getPublicProPricingSummary()]) {
      expect(text).not.toMatch(firstYearFollowedByMonthly);
    }
  });

  it('removes Holiday choices from public summaries and trial emails at and after the cutoff', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(HOLIDAY_DEAL_CUTOFF_UTC));

    const regularSummary = 'After your 7-day free trial, choose $9/month or $90/year.';
    const regularComparison = getComparisonContent(false);
    const customerEmails = [
      proTrialTwoDaysLeftEmail({ endsAt: new Date('2027-01-03T05:00:00.000Z') }).text,
      proTrialEndedEmail().text,
    ];

    expect(getPublicProPricingSummary()).toBe(regularSummary);
    expect(regularComparison.groups[0]?.rows[0]?.values.paidquick).toBe('Regular $9/month or $90/year.');
    for (const text of customerEmails) {
      expect(text).not.toContain('$5/month');
      expect(text).not.toContain('$39');
      expect(text).toContain('$9/month or $90/year');
    }
  });
});
