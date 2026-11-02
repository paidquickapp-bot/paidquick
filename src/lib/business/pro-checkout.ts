// @polsia:user-owned — client-safe request flow for PaidQuick Pro checkout.

import { apiFetch } from '@/lib/api-client';
import { nativeAppPlatform } from '@/lib/business/native-app';
import type { ProPlanKey } from '@/lib/business/pro';
import {
  type ProAccess,
  proCheckoutResponseSchema,
  proStatusResponseSchema,
} from '@/lib/contracts/pro';
import { trialStartResponseSchema } from '@/lib/contracts/pro-trial';

/**
 * `monthly` opens the $5/month subscription checkout and `annual` the $39 one-time prepaid
 * year. `continuePrepaidYear` lets someone with a prepaid year buy the next one (or switch
 * to monthly) while their current year is still active.
 */
async function checkoutWithAccess(
  plan: ProPlanKey,
  continuePrepaidYear: boolean,
  access: ProAccess,
) {
  if (access.active && access.plan !== 'trial' && !continuePrepaidYear) {
    return { kind: 'active' } as const;
  }
  // In the iPhone/Android apps, Pro is bought through Apple / Google Play on the app's own
  // subscription screen, never Stripe.
  if (nativeAppPlatform()) {
    return { kind: 'checkout', url: `/app/pro?plan=${plan}` } as const;
  }

  const checkout = await apiFetch('/api/pro/checkout', {
    method: 'POST',
    body: JSON.stringify({ plan, continueHolidayAnnual: continuePrepaidYear }),
    schema: proCheckoutResponseSchema,
  });
  return { kind: 'checkout', url: checkout.url } as const;
}

export async function startProCheckout(plan: ProPlanKey, continuePrepaidYear = false) {
  const access = await apiFetch('/api/pro/status', { schema: proStatusResponseSchema });
  return checkoutWithAccess(plan, continuePrepaidYear, access);
}

export async function startProTrialOrCheckout(plan: ProPlanKey, continuePrepaidYear = false) {
  const access = await apiFetch('/api/pro/status', { schema: proStatusResponseSchema });
  if (continuePrepaidYear) {
    return checkoutWithAccess(plan, true, access);
  }
  if (access.active && access.plan !== 'trial') return { kind: 'active' } as const;

  if (access.active || access.trialEligible === false) {
    return checkoutWithAccess(plan, false, access);
  }

  const trial = await apiFetch('/api/pro/trial/start', {
    method: 'POST',
    schema: trialStartResponseSchema,
  });
  if (trial.trialFlagged) return { kind: 'flagged' } as const;
  // In the apps the free trial just starts; the store purchase sheet is only shown when the
  // person chooses to subscribe.
  if (nativeAppPlatform()) return { kind: 'active' } as const;
  return startProCheckout(plan);
}
