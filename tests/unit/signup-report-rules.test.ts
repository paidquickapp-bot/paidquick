// @polsia:user-owned — signup billing status and invalid-address coverage.
import { describe, expect, it } from 'vitest';
import {
  failedSignupBillingLookup,
  filterSignupAccounts,
  isInvalidEmailAddress,
  signupAttributionFromMetadata,
  signupBillingDetails,
  withNoCardTrial,
} from '@/lib/business/signup-report-rules';

describe('signup report billing details', () => {
  it('shows the provider plan when an active subscription identifies one', () => {
    expect(signupBillingDetails({ active: true, status: 'active', plan: 'Pro Monthly' })).toEqual({
      plan: 'paying_pro',
      billingPlan: 'Pro Monthly',
      billingStatusReason: null,
    });
  });

  it('preserves a precise non-free subscription status', () => {
    expect(signupBillingDetails({ active: false, status: 'past_due' })).toEqual({
      plan: 'unavailable',
      billingPlan: null,
      billingStatusReason: 'Stripe subscription status: past_due.',
    });
  });

  it('shows a returned lookup error instead of inferring a free plan', () => {
    expect(signupBillingDetails({ active: false, error: 'payments_not_enabled' })).toEqual({
      plan: 'unavailable',
      billingPlan: null,
      billingStatusReason: 'Billing lookup returned an error: payments_not_enabled',
    });
  });

  it('explains thrown lookup failures', () => {
    expect(failedSignupBillingLookup(new Error('request timed out')).billingStatusReason).toBe(
      'Billing lookup failed: request timed out',
    );
  });

  it('recognizes case-insensitive .invalid addresses after trimming', () => {
    expect(isInvalidEmailAddress('  qa@example.INVALID ')).toBe(true);
    expect(isInvalidEmailAddress('person@example.test')).toBe(false);
  });

  it('filters marked QA and .invalid accounts from report input', () => {
    expect(
      filterSignupAccounts(
        [
          { id: 'real', email: 'person@example.test' },
          { id: 'qa', email: 'qa-person@example.test' },
          { id: 'invalid', email: 'signup@example.invalid' },
        ],
        new Set(['qa']),
      ),
    ).toEqual([{ id: 'real', email: 'person@example.test' }]);
  });
});

describe('signup report no-card trials', () => {
  const now = new Date('2026-11-13T15:00:00Z');
  const free = { plan: 'free' as const, billingPlan: null, billingStatusReason: null };

  it('counts an active no-card trial as a Pro trial when Stripe reports free', () => {
    expect(
      withNoCardTrial(free, { endsAt: new Date('2026-11-14T13:30:00Z'), convertedAt: null }, now),
    ).toEqual({ plan: 'pro_trial', billingPlan: null, billingStatusReason: null });
  });

  it('keeps free for expired or converted trials and for accounts without one', () => {
    expect(
      withNoCardTrial(free, { endsAt: new Date('2026-11-01T00:00:00Z'), convertedAt: null }, now),
    ).toEqual(free);
    expect(
      withNoCardTrial(
        free,
        { endsAt: new Date('2026-11-20T00:00:00Z'), convertedAt: new Date('2026-11-10T00:00:00Z') },
        now,
      ),
    ).toEqual(free);
    expect(withNoCardTrial(free, null, now)).toEqual(free);
  });

  it('never overrides paying or unavailable billing results', () => {
    const paying = {
      plan: 'paying_pro' as const,
      billingPlan: 'Pro Monthly',
      billingStatusReason: null,
    };
    const trial = { endsAt: new Date('2026-11-20T00:00:00Z'), convertedAt: null };
    expect(withNoCardTrial(paying, trial, now)).toEqual(paying);
    const unavailable = {
      plan: 'unavailable' as const,
      billingPlan: null,
      billingStatusReason: 'x',
    };
    expect(withNoCardTrial(unavailable, trial, now)).toEqual(unavailable);
  });
});

describe('signup report attribution', () => {
  it('shows a Google Ads click with its campaign tags', () => {
    expect(
      signupAttributionFromMetadata({
        utm_source: 'google',
        utm_medium: 'cpc',
        utm_campaign: 'PaidQuick | Search | EN',
        utm_term: 'free invoice maker',
        gclid: 'abc123',
      }),
    ).toEqual({
      source: 'google',
      detail: 'google / cpc / PaidQuick | Search | EN · free invoice maker · gclid',
    });
  });

  it('treats a gclid without utm tags as Google', () => {
    expect(signupAttributionFromMetadata({ gclid: 'abc' })).toEqual({
      source: 'google',
      detail: 'gclid',
    });
  });

  it('keeps verified TikTok and Meta attribution', () => {
    expect(
      signupAttributionFromMetadata({
        source: 'tiktok',
        attribution_verified: true,
        utm_source: 'tiktok',
        utm_medium: 'reel',
      }).source,
    ).toBe('tiktok');
  });

  it('lists organic tags without inventing a source', () => {
    expect(
      signupAttributionFromMetadata({
        utm_source: 'fbgroup',
        utm_medium: 'post',
        utm_campaign: 'answer-3',
      }),
    ).toEqual({ source: null, detail: 'fbgroup / post / answer-3' });
    expect(signupAttributionFromMetadata(null)).toEqual({ source: null, detail: null });
  });
});
