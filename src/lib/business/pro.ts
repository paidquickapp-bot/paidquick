// @polsia:user-owned — PaidQuick Pro business constants.

import { CANONICAL_ORIGIN } from '@/lib/business/canonical-url';

export const PRO_PRODUCT_NAME = 'PaidQuick Pro';
export const PRO_TRIAL_PERIOD_DAYS = 7;
export const PRO_DAY_MS = 24 * 60 * 60 * 1000;

/** Permanent Pro prices. Monthly is a Stripe subscription; yearly is one prepaid charge. */
export const PRO_MONTHLY_PRICE_USD = 5;
export const PRO_YEARLY_PRICE_USD = 39;
/** Percent saved by paying for a year up front versus 12 monthly payments ($60 vs $39). */
export const PRO_YEARLY_SAVINGS_PERCENT = Math.round(
  (1 - PRO_YEARLY_PRICE_USD / (PRO_MONTHLY_PRICE_USD * 12)) * 100,
);
/** A prepaid year can be bought again once access is this close to ending (or has ended). */
export const PRO_YEARLY_RENEWAL_WINDOW_DAYS = 30;

/** Stripe product name for the subscription; first-payment tracking matches this text. */
export const PRO_MONTHLY_CHECKOUT_NAME = `${PRO_PRODUCT_NAME} — monthly`;
/** Stripe product name for the one-time prepaid year; reconciliation matches this text. */
export const PRO_YEARLY_PREPAID_CHECKOUT_NAME = `${PRO_PRODUCT_NAME} — 1 year prepaid`;
/**
 * Historical Stripe product names that must still reconcile. Do not change these values:
 * they match payment events and database defaults recorded before the permanent pricing.
 */
export const LEGACY_PRO_YEARLY_PREPAID_CHECKOUT_NAME = 'Holiday annual (one-time)';
export const LEGACY_PRO_HOLIDAY_MONTHLY_CHECKOUT_NAME = `${PRO_PRODUCT_NAME} — Holiday Deal monthly`;
/** Legacy recurring annual subscription name; only used to find existing subscribers. */
export const PRO_HOLIDAY_ANNUAL_PLAN_NAME = `${PRO_PRODUCT_NAME} — Holiday Deal annual`;
export const PRO_YEARLY_PREPAID_CHECKOUT_NAMES = [
  PRO_YEARLY_PREPAID_CHECKOUT_NAME,
  LEGACY_PRO_YEARLY_PREPAID_CHECKOUT_NAME,
] as const;

export function isProYearlyPrepaidCheckoutName(value: string | null | undefined): boolean {
  const trimmed = value?.trim();
  return PRO_YEARLY_PREPAID_CHECKOUT_NAMES.some((name) => name === trimmed);
}

export const PRO_YEARLY_SAVINGS_LABEL = `Save ${PRO_YEARLY_SAVINGS_PERCENT}% vs monthly`;
export const PRO_YEARLY_COPY = `$${PRO_YEARLY_PRICE_USD}/year — save ${PRO_YEARLY_SAVINGS_PERCENT}% vs monthly. Paid once for 12 months. No auto-renew.`;
export const PRO_TRIAL_CTA_LABEL = 'Start 7-day free trial, no card needed';
export const PRO_PRICING_LINE = `$${PRO_MONTHLY_PRICE_USD}/month, or $${PRO_YEARLY_PRICE_USD}/year paid once (save ${PRO_YEARLY_SAVINGS_PERCENT}%).`;
export const PRO_TRIAL_TERMS = `Start with a 7-day free trial, no card needed. Then choose $${PRO_MONTHLY_PRICE_USD}/month, or $${PRO_YEARLY_PRICE_USD}/year paid once with no auto-renew.`;
export const PRO_TRIAL_LIMITS_DISCLOSURE =
  'Start with a 7-day free trial, no card needed. Includes 10 client emails (estimates, invoices or change orders) and 20 reminders. Making and downloading PDFs is unlimited.';

/**
 * @deprecated The time-limited Holiday Deal was replaced by permanent pricing. Kept only so
 * callers outside the pricing surfaces keep compiling; always returns true.
 */
export function isHolidayDealAvailable(_now: Date = new Date()): boolean {
  return true;
}

/** @deprecated Use PRO_YEARLY_COPY. */
export const HOLIDAY_ANNUAL_COPY = PRO_YEARLY_COPY;

export function getHomeProPricingCopy() {
  return {
    label: '7-DAY FREE TRIAL',
    amount: `$${PRO_MONTHLY_PRICE_USD}`,
    period: '/month',
    offerLine: `Or $${PRO_YEARLY_PRICE_USD}/year paid once — save ${PRO_YEARLY_SAVINGS_PERCENT}% vs monthly. No auto-renew.`,
    trialLine: 'Start with a 7-day free trial, no card needed.',
  } as const;
}

export function getPublicProPricingSummary(): string {
  return `After your 7-day free trial, choose $${PRO_MONTHLY_PRICE_USD}/month, or $${PRO_YEARLY_PRICE_USD}/year paid once (save ${PRO_YEARLY_SAVINGS_PERCENT}%, no auto-renew).`;
}

export const PRO_PLANS = {
  monthly: {
    amountUsd: PRO_MONTHLY_PRICE_USD,
    interval: 'month',
    billing: 'subscription',
    name: 'PaidQuick Pro monthly',
    checkoutName: PRO_MONTHLY_CHECKOUT_NAME,
    priceLabel: `$${PRO_MONTHLY_PRICE_USD}/month`,
    trialLabel: `Choose $${PRO_MONTHLY_PRICE_USD}/month after trial`,
    savingsLabel: null,
    description: 'Billed monthly. Cancel anytime.',
  },
  annual: {
    amountUsd: PRO_YEARLY_PRICE_USD,
    interval: 'year',
    billing: 'one_time',
    name: 'PaidQuick Pro 1 year prepaid',
    checkoutName: PRO_YEARLY_PREPAID_CHECKOUT_NAME,
    priceLabel: `$${PRO_YEARLY_PRICE_USD}/year`,
    trialLabel: `Choose $${PRO_YEARLY_PRICE_USD}/year after trial`,
    savingsLabel: PRO_YEARLY_SAVINGS_LABEL,
    description: 'Paid once for 12 months. No auto-renew — buy another year when you want.',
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

/** Trial end for a trial of `trialDays` (7 by default; referred friends get 14). */
export function getProTrialEndDate(start: Date, trialDays: number = PRO_TRIAL_PERIOD_DAYS): Date {
  return new Date(start.getTime() + trialDays * 24 * 60 * 60 * 1000);
}

/** Whole-day length of a stored trial (7 or 14), used for trial copy. */
export function getProTrialLengthDays(trial: { startedAt: Date; endsAt: Date }): number {
  const days = Math.round((trial.endsAt.getTime() - trial.startedAt.getTime()) / PRO_DAY_MS);
  return days > 0 ? days : PRO_TRIAL_PERIOD_DAYS;
}

/** Returns a Stripe-compatible whole-day trial that never ends before the app trial. */
export function getProTrialPeriodDays(endsAt: Date, now: Date = new Date()): number | null {
  const remainingMs = endsAt.getTime() - now.getTime();
  if (remainingMs <= 0) return null;
  return Math.ceil(remainingMs / PRO_DAY_MS);
}

function addOneYearUtc(start: Date): Date {
  const nextYear = start.getUTCFullYear() + 1;
  const month = start.getUTCMonth();
  const day = Math.min(start.getUTCDate(), new Date(Date.UTC(nextYear, month + 1, 0)).getUTCDate());
  return new Date(
    Date.UTC(
      nextYear,
      month,
      day,
      start.getUTCHours(),
      start.getUTCMinutes(),
      start.getUTCSeconds(),
      start.getUTCMilliseconds(),
    ),
  );
}

/** First prepaid year: starts after an active free trial, otherwise at payment. */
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
  return { accessStartsAt, accessEndsAt: addOneYearUtc(accessStartsAt) };
}

/**
 * Another prepaid year adds 12 months from the later of the payment time and the current
 * end date, so buying early never loses days. An unbroken window keeps its start date.
 */
export function getProYearlyRenewalAccessWindow(
  current: { accessStartsAt: Date; accessEndsAt: Date },
  paidAt: Date,
): { accessStartsAt: Date; accessEndsAt: Date } {
  const stillActive = current.accessEndsAt.getTime() > paidAt.getTime();
  const extendFrom = stillActive ? current.accessEndsAt : paidAt;
  return {
    accessStartsAt: stillActive ? new Date(current.accessStartsAt) : new Date(paidAt),
    accessEndsAt: addOneYearUtc(extendFrom),
  };
}

/** True when a prepaid year has ended or ends within the renewal window. */
export function canBuyAnotherProYear(accessEndsAt: Date, now: Date = new Date()): boolean {
  return accessEndsAt.getTime() - now.getTime() <= PRO_YEARLY_RENEWAL_WINDOW_DAYS * PRO_DAY_MS;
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
  _billingInterval?: ProBillingInterval,
): string {
  const periodEnd = formatProDate(currentPeriodEnd);
  if (status === 'trialing') {
    return periodEnd ? `Trial ends ${periodEnd}.` : 'Your free trial is active.';
  }
  if (status === 'active') {
    if (!periodEnd) return 'Your Pro subscription is active.';
    // Older subscriptions may renew at their original price, so no price is stated here.
    return `Next renewal ${periodEnd}.`;
  }
  if (status === 'one_time') {
    return periodEnd
      ? `Your prepaid Pro year ends ${periodEnd}. It does not renew automatically.`
      : 'Your prepaid Pro year does not renew automatically.';
  }
  if (status === 'holiday_ended') {
    return periodEnd
      ? `Your prepaid Pro year ended ${periodEnd}. Your account data is saved.`
      : 'Your prepaid Pro year ended. Your account data is saved.';
  }
  return 'Your Pro subscription is active.';
}
