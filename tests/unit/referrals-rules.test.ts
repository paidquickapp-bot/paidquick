import { describe, expect, it } from 'vitest';
import {
  applyInvoiceAttribution,
  referralInvoiceAttribution,
} from '@/lib/business/invoice-attribution';
import {
  generateReferralCode,
  isReferralEarningAvailable,
  isReferralPayoutDay,
  isSelfReferral,
  isValidReferralCode,
  normalizeReferralCode,
  REFERRAL_HOLD_DAYS,
  REFERRAL_SLIDER_STEPS,
  readReferralCookie,
  referralAvailableAt,
  referralCalculator,
  referralCodePrefix,
  referralCountFromSlider,
  referralCreditCents,
  referralLandingPath,
  referralLink,
  referralPeriodKey,
  referralRewardCents,
  shouldSetReferralCookie,
  sliderFromReferralCount,
} from '@/lib/business/referrals-rules';

describe('referral codes', () => {
  it('derives a short readable code from the first name plus 4 random characters', () => {
    const code = generateReferralCode('María José Pérez');
    expect(code).toMatch(/^maria[a-z2-9]{4}$/);
    expect(isValidReferralCode(code)).toBe(true);
  });

  it('falls back to a neutral prefix for names without usable letters', () => {
    expect(referralCodePrefix('李')).toBe('pq');
    expect(referralCodePrefix('')).toBe('pq');
    expect(referralCodePrefix('Bartholomew')).toBe('bartholo');
    expect(generateReferralCode(null)).toMatch(/^pq[a-z2-9]{4}$/);
  });

  it('produces varied codes for the same name (collisions are retried server-side)', () => {
    const codes = new Set(Array.from({ length: 200 }, () => generateReferralCode('Sam')));
    expect(codes.size).toBeGreaterThan(190);
    for (const code of codes) expect(code).toMatch(/^sam[a-z2-9]{4}$/);
  });

  it('normalizes and validates codes from URLs and cookies', () => {
    expect(normalizeReferralCode('SAM7k2q')).toBe('sam7k2q');
    expect(normalizeReferralCode('../etc')).toBeNull();
    expect(normalizeReferralCode('a b')).toBeNull();
    expect(normalizeReferralCode('%E0%A4%A')).toBeNull();
    expect(referralLink('sam7k2q', 'https://www.paidquickapp.com')).toBe(
      'https://www.paidquickapp.com/r/sam7k2q',
    );
  });
});

describe('cookie attribution rules', () => {
  it('reads pq_ref from a cookie header', () => {
    expect(readReferralCookie('a=1; pq_ref=sam7k2q; b=2')).toBe('sam7k2q');
    expect(readReferralCookie('pq_ref=')).toBeNull();
    expect(readReferralCookie(undefined)).toBeNull();
  });

  it('first click wins while the existing code is real', () => {
    expect(
      shouldSetReferralCookie({
        existingCode: 'first1234',
        existingCodeIsKnown: true,
        incomingCode: 'second123',
      }),
    ).toBe(false);
  });

  it('sets the cookie when it is empty or points at an unknown code', () => {
    expect(
      shouldSetReferralCookie({
        existingCode: null,
        existingCodeIsKnown: false,
        incomingCode: 'sam7k2q',
      }),
    ).toBe(true);
    expect(
      shouldSetReferralCookie({
        existingCode: 'gone1234',
        existingCodeIsKnown: false,
        incomingCode: 'sam7k2q',
      }),
    ).toBe(true);
    expect(
      shouldSetReferralCookie({
        existingCode: null,
        existingCodeIsKnown: false,
        incomingCode: null,
      }),
    ).toBe(false);
  });

  it('blocks self-referrals by user id and by normalized email', () => {
    const base = { referrerUserId: 'u1', referrerEmail: 'Sam.Smith+jobs@gmail.com' };
    expect(isSelfReferral({ ...base, referredUserId: 'u1', referredEmail: 'x@y.com' })).toBe(true);
    expect(
      isSelfReferral({ ...base, referredUserId: 'u2', referredEmail: 'samsmith@googlemail.com' }),
    ).toBe(true);
    expect(
      isSelfReferral({ ...base, referredUserId: 'u2', referredEmail: 'friend@gmail.com' }),
    ).toBe(false);
  });

  it('lands on Spanish home for ?lang=es or Spanish referrers and keeps utm params', () => {
    expect(referralLandingPath(new URLSearchParams('utm_source=fb&x=1'), 'en')).toBe(
      '/?utm_source=fb',
    );
    expect(referralLandingPath(new URLSearchParams('lang=es'), 'en')).toBe('/es');
    expect(referralLandingPath(new URLSearchParams(''), 'es')).toBe('/es');
    expect(referralLandingPath(new URLSearchParams('lang=en'), 'es')).toBe('/');
  });
});

describe('rewards, holds and payouts math', () => {
  it('pays $2 per monthly payment and $10 per yearly purchase', () => {
    expect(referralRewardCents('monthly')).toBe(200);
    expect(referralRewardCents('yearly')).toBe(1000);
  });

  it('makes earnings available 30 days after the payment', () => {
    const paidAt = new Date('2026-11-03T10:00:00.000Z');
    const availableAt = referralAvailableAt(paidAt);
    expect(REFERRAL_HOLD_DAYS).toBe(30);
    expect(availableAt.toISOString()).toBe('2026-12-03T10:00:00.000Z');
    expect(isReferralEarningAvailable(availableAt, new Date('2026-12-03T09:59:59.000Z'))).toBe(
      false,
    );
    expect(isReferralEarningAvailable(availableAt, new Date('2026-12-03T10:00:00.000Z'))).toBe(
      true,
    );
  });

  it('converts earnings to Pro credit at x1.25', () => {
    expect(referralCreditCents(200)).toBe(250);
    expect(referralCreditCents(2600)).toBe(3250);
  });

  it('keys payouts by UTC month and only acts on the 1st', () => {
    expect(referralPeriodKey(new Date('2026-12-01T00:30:00.000Z'))).toBe('2026-12');
    expect(isReferralPayoutDay(new Date('2026-12-01T23:59:00.000Z'))).toBe(true);
    expect(isReferralPayoutDay(new Date('2026-12-02T00:00:00.000Z'))).toBe(false);
  });
});

describe('earnings calculator', () => {
  it('multiplies $2/month and $24/year by the number of referrals', () => {
    expect(referralCalculator(1)).toMatchObject({ monthlyCents: 200, yearlyCents: 2400 });
    expect(referralCalculator(10)).toMatchObject({ monthlyCents: 2000, yearlyCents: 24000 });
  });

  it('clamps to 1..5000 and flags when referrals cover the $5 Pro plan', () => {
    expect(referralCalculator(0).count).toBe(1);
    expect(referralCalculator(500).count).toBe(500);
    expect(referralCalculator(9000).count).toBe(5000);
    expect(referralCalculator(5000)).toMatchObject({
      monthlyCents: 1_000_000,
      yearlyCents: 12_000_000,
    });
    expect(referralCalculator(2).coversOwnPro).toBe(false);
    expect(referralCalculator(3)).toMatchObject({ monthlyCents: 600, coversOwnPro: true });
  });
});

describe('calculator slider', () => {
  it('covers 1 to 5000 and round-trips', () => {
    expect(referralCountFromSlider(0)).toBe(1);
    expect(referralCountFromSlider(REFERRAL_SLIDER_STEPS)).toBe(5000);
    for (const count of [1, 3, 10, 50, 100, 500, 1000, 5000]) {
      expect(
        Math.abs(referralCountFromSlider(sliderFromReferralCount(count)) - count),
      ).toBeLessThanOrEqual(Math.max(1, count * 0.02));
    }
  });
});

describe('free invoice footer', () => {
  it('uses the referral link for signed-in Free accounts and strips it cleanly', () => {
    const attribution = referralInvoiceAttribution('sam7k2q');
    expect(attribution).toBe('Made with PaidQuick · paidquickapp.com/r/sam7k2q');
    expect(referralInvoiceAttribution(null)).toBe('Made with PaidQuick · paidquickapp.com');
    const document = { footer: 'Thanks.' } as Parameters<typeof applyInvoiceAttribution>[0];
    const withFooter = applyInvoiceAttribution(document, false, attribution);
    expect(withFooter.footer).toBe(`Thanks. ${attribution}`);
    expect(applyInvoiceAttribution(withFooter, true).footer).toBe('Thanks.');
  });
});
