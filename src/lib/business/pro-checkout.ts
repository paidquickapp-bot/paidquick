// @polsia:user-owned — client-safe request flow for PaidQuick Pro checkout.

import { apiFetch } from '@/lib/api-client';
import type { ProPlanKey } from '@/lib/business/pro';
import {
  type ProAccess,
  proCheckoutResponseSchema,
  proStatusResponseSchema,
} from '@/lib/contracts/pro';
import { trialStartResponseSchema } from '@/lib/contracts/pro-trial';

async function checkoutWithAccess(
  plan: ProPlanKey,
  holidayDeal: boolean,
  continueHolidayAnnual: boolean,
  access: ProAccess,
) {
  if (access.active && access.plan !== 'trial' && !continueHolidayAnnual) {
    return { kind: 'active' } as const;
  }

  const checkout = await apiFetch('/api/pro/checkout', {
    method: 'POST',
    body: JSON.stringify({ plan, holidayDeal, continueHolidayAnnual }),
    schema: proCheckoutResponseSchema,
  });
  return { kind: 'checkout', url: checkout.url } as const;
}

export async function startProCheckout(
  plan: ProPlanKey,
  holidayDeal = false,
  continueHolidayAnnual = false,
) {
  const access = await apiFetch('/api/pro/status', { schema: proStatusResponseSchema });
  return checkoutWithAccess(plan, holidayDeal, continueHolidayAnnual, access);
}

export async function startProTrialOrCheckout(
  plan: ProPlanKey,
  holidayDeal = false,
  continueHolidayAnnual = false,
) {
  const access = await apiFetch('/api/pro/status', { schema: proStatusResponseSchema });
  if (continueHolidayAnnual) {
    return checkoutWithAccess(plan, holidayDeal, true, access);
  }
  if (access.active && access.plan !== 'trial') return { kind: 'active' } as const;

  if (access.active || access.trialEligible === false) {
    return checkoutWithAccess(plan, holidayDeal, false, access);
  }

  const trial = await apiFetch('/api/pro/trial/start', {
    method: 'POST',
    schema: trialStartResponseSchema,
  });
  if (trial.trialFlagged) return { kind: 'flagged' } as const;
  return startProCheckout(plan, holidayDeal, continueHolidayAnnual);
}
