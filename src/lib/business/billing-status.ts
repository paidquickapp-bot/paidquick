// @polsia:user-owned — one Pro billing answer for an email: Pro bought in the phone apps
// (App Store / Google Play via RevenueCat) first, then the website's Stripe subscription.
import 'server-only';

import { getStoreSubscriptionStatus } from '@/lib/business/store-subscriptions';
import { getSubscriptionStatus } from '@/lib/stripe-billing/client';
import type { SubscriptionStatusResult } from '@/lib/stripe-billing/schema';

export async function getBillingStatus(input: {
  email: string;
}): Promise<SubscriptionStatusResult> {
  try {
    const store = await getStoreSubscriptionStatus(input.email);
    if (store) return store;
  } catch {
    // The store lookup is local; if it fails, fall through to Stripe rather than deny access.
  }
  return getSubscriptionStatus(input);
}
