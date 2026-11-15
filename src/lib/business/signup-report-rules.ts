// @polsia:user-owned — billing display and report exclusion rules.

import { isReportExcludedEmail } from '@/lib/business/report-exclusion-rules';
import type { SubscriptionStatusResult } from '@/lib/stripe-billing/schema';

export type SignupPlan = 'free' | 'pro_trial' | 'paying_pro' | 'unavailable';

export interface SignupBillingDetails {
  plan: SignupPlan;
  billingPlan: string | null;
  billingStatusReason: string | null;
}

function actualPlanName(status: SubscriptionStatusResult): string | null {
  const plan = status.plan?.trim();
  return status.active && plan ? plan : null;
}

export function signupBillingDetails(status: SubscriptionStatusResult): SignupBillingDetails {
  const billingPlan = actualPlanName(status);
  if (status.error) {
    return {
      plan: 'unavailable',
      billingPlan,
      billingStatusReason: `Billing lookup returned an error: ${status.error}`,
    };
  }
  if (!status.active && status.status === 'not_found') {
    return { plan: 'free', billingPlan: null, billingStatusReason: null };
  }
  if (status.active && status.status === 'trialing') {
    return { plan: 'pro_trial', billingPlan, billingStatusReason: null };
  }
  if (status.active && status.status === 'active') {
    return { plan: 'paying_pro', billingPlan, billingStatusReason: null };
  }
  if (status.status && status.status !== 'not_found') {
    return {
      plan: 'unavailable',
      billingPlan,
      billingStatusReason: `Stripe subscription status: ${status.status}.`,
    };
  }
  return {
    plan: 'unavailable',
    billingPlan,
    billingStatusReason: status.active
      ? 'Billing access is active, but the subscription status was not returned.'
      : 'The billing lookup did not return a subscription status.',
  };
}

export interface SignupNoCardTrial {
  endsAt: Date;
  convertedAt: Date | null;
}

/**
 * The no-card Pro trial lives in the ProTrial table, not in Stripe, so a Stripe
 * lookup reports those accounts as free. Count an unexpired, unconverted
 * no-card trial as a Pro trial; paid, errored or unavailable results stay as-is.
 */
export function withNoCardTrial(
  details: SignupBillingDetails,
  trial: SignupNoCardTrial | null | undefined,
  now: Date,
): SignupBillingDetails {
  if (details.plan !== 'free' || !trial) return details;
  if (trial.convertedAt || trial.endsAt.getTime() <= now.getTime()) return details;
  return { plan: 'pro_trial', billingPlan: null, billingStatusReason: null };
}

export function failedSignupBillingLookup(error: unknown): SignupBillingDetails {
  const detail = error instanceof Error ? error.message.trim() : '';
  return {
    plan: 'unavailable',
    billingPlan: null,
    billingStatusReason: detail
      ? `Billing lookup failed: ${detail}`
      : 'Billing lookup failed before a subscription status was returned.',
  };
}

export function isInvalidEmailAddress(email: string): boolean {
  return email.trim().toLowerCase().endsWith('.invalid');
}

export function filterSignupAccounts<T extends { id: string; email: string }>(
  accounts: readonly T[],
  qaUserIds: ReadonlySet<string>,
  configuredExclusions?: ReadonlySet<string>,
): T[] {
  return accounts.filter(
    (account) =>
      !qaUserIds.has(account.id) &&
      (configuredExclusions
        ? !isReportExcludedEmail(account.email, configuredExclusions)
        : !isInvalidEmailAddress(account.email)),
  );
}

export type SignupAttributionSource = 'tiktok' | 'meta' | 'google';

export interface SignupAttribution {
  source: SignupAttributionSource | null;
  /** First-touch campaign tags, e.g. "google / cpc / search-test · gclid". */
  detail: string | null;
}

function metadataString(metadata: Record<string, unknown>, key: string): string | undefined {
  const value = metadata[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/**
 * Attribution for one account from its signup / trial_started event metadata (first-touch
 * campaign cookie). Verified TikTok/Meta stays as before; a Google Ads click (gclid, or
 * utm_source google) shows as google; every utm tag is listed in `detail`.
 */
export function signupAttributionFromMetadata(metadata: unknown): SignupAttribution {
  if (typeof metadata !== 'object' || metadata === null || Array.isArray(metadata)) {
    return { source: null, detail: null };
  }
  const record = metadata as Record<string, unknown>;
  const utmSource = metadataString(record, 'utm_source');
  const gclid = metadataString(record, 'gclid');
  let source: SignupAttributionSource | null = null;
  if (
    record.attribution_verified === true &&
    (record.source === 'tiktok' || record.source === 'meta')
  ) {
    source = record.source;
  } else if (
    gclid ||
    ['google', 'adwords', 'google_ads'].includes(utmSource?.toLowerCase() ?? '')
  ) {
    source = 'google';
  }
  const tags = [
    utmSource,
    metadataString(record, 'utm_medium'),
    metadataString(record, 'utm_campaign'),
  ]
    .filter((value): value is string => Boolean(value))
    .join(' / ');
  const extras = [
    metadataString(record, 'utm_content'),
    metadataString(record, 'utm_term'),
    gclid ? 'gclid' : undefined,
  ].filter((value): value is string => Boolean(value));
  const detail = [tags, ...extras].filter(Boolean).join(' · ').slice(0, 200);
  return { source, detail: detail || null };
}
