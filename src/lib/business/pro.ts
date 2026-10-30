// @polsia:user-owned — PaidQuick Pro business constants.

import { CANONICAL_ORIGIN } from '@/lib/business/canonical-url';

export const PRO_PRODUCT_NAME = 'PaidQuick Pro';
export const PRO_TRIAL_PERIOD_DAYS = 7;
export const PRO_DAY_MS = 24 * 60 * 60 * 1000;
export const PRO_HOLIDAY_ANNUAL_PLAN_NAME = `${PRO_PRODUCT_NAME} — Holiday Deal annual`;
export const PRO_HOLIDAY_ANNUAL_ONE_TIME_LABEL = 'Holiday annual (one-time)';
export const PRO_HOLIDAY_ANNUAL_AMOUNT_USD = 39;
export const HOLIDAY_ANNUAL_BUTTON_LABEL = 'Choose Holiday Deal - $39 for 1 year';
export const HOLIDAY_ANNUAL_COPY =
  '$39 one-time for your first year. Renew at $90/year only if you choose. No auto-renewal.';
export const HOLIDAY_TRIAL_PRICE_LINE =
  'Start with a 7-day free trial, no card needed. The Holiday monthly subscription and the $39 one-time annual purchase are separate choices.';
export const HOLIDAY_REGULAR_PRICE_COMPARISON = 'Regular $9/month or $90/year.';
export const PRO_TRIAL_TERMS =
  'Start with a 7-day free trial, no card needed. After your trial, choose $9/month or $90/year to continue.';
export const PRO_TRIAL_LIMITS_DISCLOSURE =
  'Start with a 7-day free trial, no card needed. Includes 10 estimate or invoice sends and 20 reminders during your trial.';
export const HOLIDAY_DEAL_COPY = `Holiday Deal through Dec 31, 2026 at 11:59 PM ET: Start with the existing 7-day free trial, no card needed. After the trial, choose one of two separate Holiday options: Pro monthly at $5/month, locked in for life while that subscription remains active, or the one-time annual purchase: ${HOLIDAY_ANNUAL_COPY} Regular subscription prices are $9/month or $90/year.`;
export const HOLIDAY_DEAL_CUTOFF_UTC = Date.parse('2027-01-01T05:00:00.000Z');

export function isHolidayDealAvailable(now: Date = new Date()): boolean {
  return now.getTime() < HOLIDAY_DEAL_CUTOFF_UTC;
}

export function getHomeProPricingCopy(now: Date = new Date()) {
  if (isHolidayDealAvailable(now)) {
    return {
      holidayDealAvailable: true,
      label: 'HOLIDAY DEAL',
      amount: '$5',
      period: '/month',
      lifetimeCopy: 'locked in for life',
      offerLine: HOLIDAY_ANNUAL_COPY,
      trialLine: HOLIDAY_TRIAL_PRICE_LINE,
      smallPrint: HOLIDAY_REGULAR_PRICE_COMPARISON,
    } as const;
  }

  return {
    holidayDealAvailable: false,
    label: '7-DAY FREE TRIAL',
    amount: '$9',
    period: '/month',
    lifetimeCopy: null,
    offerLine: null,
    trialLine: PRO_TRIAL_TERMS,
    smallPrint: null,
  } as const;
}

export function getPublicProPricingSummary(now: Date = new Date()): string {
  return isHolidayDealAvailable(now)
    ? `Holiday Deal through Dec 31, 2026 at 11:59 PM ET: Start with a 7-day free trial, no card needed. After the trial, choose one of two separate options: the $5/month Holiday subscription, or the one-time annual purchase: ${HOLIDAY_ANNUAL_COPY} Regular subscription prices are $9/month or $90/year.`
    : 'After your 7-day free trial, choose $9/month or $90/year.';
}

export const PRO_PLANS = {
  monthly: {
    amountUsd: 9,
    interval: 'month',
    name: 'PaidQuick Pro monthly',
    priceLabel: '$9/month',
    trialLabel: 'Choose $9/month after trial',
    savingsLabel: null,
  },
  annual: {
    amountUsd: 90,
    interval: 'year',
    name: 'PaidQuick Pro annual',
    priceLabel: '$90/year',
    trialLabel: 'Choose $90/year after trial',
    savingsLabel: 'Two months free compared with monthly billing',
  },
} as const;

export const PRO_PLAN_KEYS = ['monthly', 'annual'] as const;
export type ProPlanKey = (typeof PRO_PLAN_KEYS)[number];
export type ProBillingInterval = 'month' | 'year';

// Compatibility aliases for existing monthly-only consumers.
export const PRO_MONTHLY_AMOUNT_USD = PRO_PLANS.monthly.amountUsd;
export const PRO_BILLING_INTERVAL = PRO_PLANS.monthly.interval;
export const PRO_ANNUAL_AMOUNT_USD = PRO_PLANS.annual.amountUsd;
export const PRO_CANONICAL_ORIGIN = CANONICAL_ORIGIN;
export const PRO_PATH = '/pro' as const;
export const PRO_SUCCESS_PATH = '/pro/success' as const;
export const PRO_PORTAL_RETURN_PATH = PRO_PATH;

export function isProPlanKey(value: unknown): value is ProPlanKey {
  return value === 'monthly' || value === 'annual';
}

export function getProTrialEndDate(start: Date): Date {
  return new Date(start.getTime() + PRO_TRIAL_PERIOD_DAYS * 24 * 60 * 60 * 1000);
}

/** Returns a Stripe-compatible whole-day trial that never ends before the app trial. */
export function getProTrialPeriodDays(endsAt: Date, now: Date = new Date()): number | null {
  const remainingMs = endsAt.getTime() - now.getTime();
  if (remainingMs <= 0) return null;
  return Math.ceil(remainingMs / PRO_DAY_MS);
}

export function getHolidayAnnualAccessWindow(
  paidAt: Date,
  trial?: { startedAt: Date; endsAt: Date } | null,
): { accessStartsAt: Date; accessEndsAt: Date } {
  const trialWasActiveAtPurchase =
    trial !== null &&
    trial !== undefined &&
    trial.startedAt.getTime() <= paidAt.getTime() &&
    trial.endsAt.getTime() > paidAt.getTime();
  const accessStartsAt = trialWasActiveAtPurchase ? new Date(trial.endsAt) : new Date(paidAt);
  const nextYear = accessStartsAt.getUTCFullYear() + 1;
  const month = accessStartsAt.getUTCMonth();
  const day = Math.min(
    accessStartsAt.getUTCDate(),
    new Date(Date.UTC(nextYear, month + 1, 0)).getUTCDate(),
  );
  const accessEndsAt = new Date(
    Date.UTC(
      nextYear,
      month,
      day,
      accessStartsAt.getUTCHours(),
      accessStartsAt.getUTCMinutes(),
      accessStartsAt.getUTCSeconds(),
      accessStartsAt.getUTCMilliseconds(),
    ),
  );
  return { accessStartsAt, accessEndsAt };
}

export function isHolidayAnnualAccessActive(
  accessStartsAt: Date,
  accessEndsAt: Date,
  now: Date,
): boolean {
  return accessStartsAt.getTime() <= now.getTime() && accessEndsAt.getTime() > now.getTime();
}

export function isWithinHolidayAnnualReminderWindow(
  accessEndsAt: Date,
  daysBeforeEnd: 30 | 7,
  now: Date,
): boolean {
  const remainingMs = accessEndsAt.getTime() - now.getTime();
  return (
    remainingMs > (daysBeforeEnd - 1) * PRO_DAY_MS && remainingMs <= daysBeforeEnd * PRO_DAY_MS
  );
}

/** Daily renewal scans send during the 24 hours from six to seven days before renewal. */
export function isWithinProRenewalReminderWindow(renewalAt: Date, now: Date): boolean {
  const remainingMs = renewalAt.getTime() - now.getTime();
  return remainingMs > 6 * PRO_DAY_MS && remainingMs <= 7 * PRO_DAY_MS;
}

export function formatProDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(date);
}

export function getProTrialDisclosure(
  start: Date,
  billingInterval: ProBillingInterval = PRO_BILLING_INTERVAL,
): string {
  const trialEnd = formatProDate(getProTrialEndDate(start));
  const plan = billingInterval === 'year' ? PRO_PLANS.annual : PRO_PLANS.monthly;
  return `Your 7-day free trial ends ${trialEnd}. Choose ${plan.priceLabel} if you want to continue with Pro.`;
}

export function getProStatusDisclosure(
  status: string | undefined,
  currentPeriodEnd: string | null | undefined,
  billingInterval?: ProBillingInterval,
): string {
  const periodEnd = formatProDate(currentPeriodEnd);
  if (status === 'trialing') {
    return periodEnd ? `Trial ends ${periodEnd}.` : 'Your free trial is active.';
  }
  if (status === 'active') {
    if (!periodEnd) return 'Your Pro subscription is active.';
    if (!billingInterval) return `Next renewal ${periodEnd}.`;
    const plan = billingInterval === 'year' ? PRO_PLANS.annual : PRO_PLANS.monthly;
    return `Next renewal ${periodEnd} at ${plan.priceLabel}.`;
  }
  if (status === 'one_time') {
    return periodEnd
      ? `Your Holiday annual Pro access ends ${periodEnd}. No auto-renewal.`
      : 'Your Holiday annual Pro access does not renew automatically.';
  }
  if (status === 'holiday_ended') {
    return periodEnd
      ? `Your Holiday annual Pro access ended ${periodEnd}. Your account data is retained.`
      : 'Your Holiday annual Pro access ended. Your account data is retained.';
  }
  return 'Your Pro subscription is active.';
}
