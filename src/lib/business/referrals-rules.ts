// @polsia:user-owned — client-safe "Refer & Earn" rules: codes, cookie attribution, rewards, math.
//
// One level only: a referrer earns on payments made by the people THEY referred. Nothing in
// this program ever looks further up the chain.

import { CANONICAL_ORIGIN } from '@/lib/business/canonical-url';
import { normalizeUiLanguage } from '@/lib/i18n/ui-language';

/** First-party cookie holding the referral code from the first referral link a visitor opened. */
export const REFERRAL_COOKIE = 'pq_ref';
export const REFERRAL_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 60;

/** Friend reward: referred accounts get a longer no-card Pro trial. */
export const REFERRED_TRIAL_DAYS = 14;

/** Referrer rewards, in cents. */
export const REFERRAL_MONTHLY_REWARD_CENTS = 200;
export const REFERRAL_YEARLY_REWARD_CENTS = 1000;
/** Each earning is held this long after its payment (refund / chargeback protection). */
export const REFERRAL_HOLD_DAYS = 30;
export const REFERRAL_MIN_PAYOUT_CENTS = 2500;
/** "Use as Pro credit": $2.50 of credit for every $2.00 earned. */
export const REFERRAL_CREDIT_MULTIPLIER = 1.25;

export const REFERRAL_CALCULATOR_MIN = 1;
export const REFERRAL_CALCULATOR_MAX = 5000;
export const REFERRAL_CALCULATOR_PRESETS = [10, 50, 100, 500, 1000, 5000] as const;

const SLIDER_STEPS = 1000;
const SLIDER_CURVE = 2.5;

/** Slider position (0..1000) → count, curved so small numbers stay easy to pick. */
export function referralCountFromSlider(position: number): number {
  const ratio = Math.min(1, Math.max(0, position / SLIDER_STEPS));
  return clampReferralCount(
    REFERRAL_CALCULATOR_MIN +
      (REFERRAL_CALCULATOR_MAX - REFERRAL_CALCULATOR_MIN) * ratio ** SLIDER_CURVE,
  );
}

/** Inverse of referralCountFromSlider. */
export function sliderFromReferralCount(count: number): number {
  const ratio =
    (clampReferralCount(count) - REFERRAL_CALCULATOR_MIN) /
    (REFERRAL_CALCULATOR_MAX - REFERRAL_CALCULATOR_MIN);
  return Math.round(ratio ** (1 / SLIDER_CURVE) * SLIDER_STEPS);
}

export const REFERRAL_SLIDER_STEPS = SLIDER_STEPS;

export const REFERRAL_DISCLAIMER =
  'Examples only, not a promise of income. You earn only when people you refer pay for Pro, and only while they stay.';

export type ReferralEarningKind = 'monthly' | 'yearly' | 'clawback';
export type ReferralEarningStatus = 'pending' | 'available' | 'paid' | 'voided';
export type ReferralPayoutMethod = 'stripe' | 'credit';
export type ReferralPreferredMethod = 'cash' | 'credit';
export type ReferralLanguage = 'en' | 'es';

const DAY_MS = 24 * 60 * 60 * 1000;

// Lowercase letters and digits without look-alikes (no 0/o, 1/l/i).
const RANDOM_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const CODE_PATTERN = /^[a-z0-9]{4,24}$/;

export function isValidReferralCode(value: unknown): value is string {
  return typeof value === 'string' && CODE_PATTERN.test(value);
}

/** Lowercases and validates a code from a URL or cookie; returns null when it can't be a code. */
export function normalizeReferralCode(value: string | null | undefined): string | null {
  if (!value) return null;
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }
  const normalized = decoded.trim().toLowerCase();
  return isValidReferralCode(normalized) ? normalized : null;
}

/** First name, ASCII letters only, at most 8 characters ("María José" -> "maria"). */
export function referralCodePrefix(name: string | null | undefined): string {
  const first =
    (name ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().split(/\s+/)[0] ?? '';
  const letters = first.replace(/[^a-z]/g, '').slice(0, 8);
  return letters.length >= 2 ? letters : 'pq';
}

export function randomReferralSuffix(
  length = 4,
  random: (size: number) => Uint8Array = (size) => crypto.getRandomValues(new Uint8Array(size)),
): string {
  const bytes = random(length);
  let out = '';
  for (let index = 0; index < length; index += 1) {
    out += RANDOM_ALPHABET[(bytes[index] ?? 0) % RANDOM_ALPHABET.length];
  }
  return out;
}

/** e.g. "maria7k2q": readable first-name prefix + 4 random characters. */
export function generateReferralCode(
  name: string | null | undefined,
  random?: (size: number) => Uint8Array,
): string {
  return `${referralCodePrefix(name)}${randomReferralSuffix(4, random)}`;
}

export function referralLinkPath(code: string): string {
  return `/r/${encodeURIComponent(code)}`;
}

export function referralLink(code: string, origin: string = CANONICAL_ORIGIN): string {
  return `${origin.replace(/\/+$/, '')}${referralLinkPath(code)}`;
}

/** Short host-style link for the free-invoice footer: "paidquickapp.com/r/maria7k2q". */
export function referralFooterLink(code: string): string {
  return `paidquickapp.com${referralLinkPath(code)}`;
}

const KEPT_LANDING_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

/** Landing path: Spanish home for ?lang=es or a referrer who shares in Spanish; keeps utm params. */
export function referralLandingPath(
  search: URLSearchParams,
  referrerLanguage: string | null,
): string {
  const lang = normalizeUiLanguage(search.get('lang'));
  const spanish = lang === 'es' || (lang === null && referrerLanguage === 'es');
  const kept = new URLSearchParams();
  for (const key of KEPT_LANDING_PARAMS) {
    const value = search.get(key);
    if (value) kept.set(key, value.slice(0, 128));
  }
  const query = kept.toString();
  return `${spanish ? '/es' : '/'}${query ? `?${query}` : ''}`;
}

export function readReferralCookie(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === REFERRAL_COOKIE) return normalizeReferralCode(rest.join('='));
  }
  return null;
}

/**
 * First click wins: an existing cookie that still points at a real code is kept; an empty,
 * malformed or unknown one is replaced by the code from this visit.
 */
export function shouldSetReferralCookie(input: {
  existingCode: string | null;
  existingCodeIsKnown: boolean;
  incomingCode: string | null;
}): boolean {
  if (!input.incomingCode) return false;
  if (!input.existingCode || !input.existingCodeIsKnown) return true;
  return false;
}

/** Compares accounts ignoring case, "+tags" and Gmail dots, so obvious self-referrals are blocked. */
export function normalizeEmailForReferral(email: string): string {
  const [rawLocal = '', rawDomain = ''] = email.trim().toLowerCase().split('@');
  const domain = rawDomain === 'googlemail.com' ? 'gmail.com' : rawDomain;
  let local = rawLocal.split('+')[0] ?? '';
  if (domain === 'gmail.com') local = local.replaceAll('.', '');
  return `${local}@${domain}`;
}

export function isSelfReferral(input: {
  referrerUserId: string;
  referrerEmail: string;
  referredUserId: string;
  referredEmail: string;
}): boolean {
  return (
    input.referrerUserId === input.referredUserId ||
    normalizeEmailForReferral(input.referrerEmail) ===
      normalizeEmailForReferral(input.referredEmail)
  );
}

export function referralRewardCents(kind: 'monthly' | 'yearly'): number {
  return kind === 'monthly' ? REFERRAL_MONTHLY_REWARD_CENTS : REFERRAL_YEARLY_REWARD_CENTS;
}

export function referralAvailableAt(paidAt: Date): Date {
  return new Date(paidAt.getTime() + REFERRAL_HOLD_DAYS * DAY_MS);
}

export function isReferralEarningAvailable(availableAt: Date, now: Date = new Date()): boolean {
  return availableAt.getTime() <= now.getTime();
}

export function referralCreditCents(earnedCents: number): number {
  return Math.round(earnedCents * REFERRAL_CREDIT_MULTIPLIER);
}

/** UTC month key used to make payouts idempotent: "2026-11". */
export function referralPeriodKey(now: Date): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function isReferralPayoutDay(now: Date): boolean {
  return now.getUTCDate() === 1;
}

export function startOfUtcMonth(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export function clampReferralCount(value: number): number {
  if (!Number.isFinite(value)) return REFERRAL_CALCULATOR_MIN;
  return Math.min(REFERRAL_CALCULATOR_MAX, Math.max(REFERRAL_CALCULATOR_MIN, Math.round(value)));
}

/** Calculator: $2 per month and $24 per year for each referral who stays on monthly Pro. */
export function referralCalculator(count: number): {
  count: number;
  monthlyCents: number;
  yearlyCents: number;
  coversOwnPro: boolean;
} {
  const n = clampReferralCount(count);
  const monthlyCents = n * REFERRAL_MONTHLY_REWARD_CENTS;
  return {
    count: n,
    monthlyCents,
    yearlyCents: monthlyCents * 12,
    // 3 referrals: $6/month > the $5/month Pro price.
    coversOwnPro: monthlyCents > 500,
  };
}

export function formatReferralUsd(cents: number): string {
  return (cents / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });
}

export function buildFacebookShareUrl(link: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`;
}
