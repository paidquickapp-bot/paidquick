// @polsia:user-owned — authenticated PaidQuick Pro access status.

import 'server-only';

import { NextResponse } from 'next/server';
import { isHolidayAnnualAccessActive } from '@/lib/business/pro';
import { isOwnerAccount, isQaProBusiness } from '@/lib/business/pro-access';
import { getProTrial, hasPreviousProTrial } from '@/lib/business/pro-trial';
import { REPEAT_TRIAL_MESSAGE } from '@/lib/business/pro-trial-eligibility';
import {
  getCampaignAttributionFromHeaders,
  getVisitorIdFromHeaders,
  recordProLifecycleEvent,
} from '@/lib/business/product-events';
import { proStatusResponseSchema } from '@/lib/contracts/pro';
import { prisma } from '@/lib/db';
import { requireAuth, type SessionUser } from '@/lib/require-auth';
import { getSubscriptionStatus } from '@/lib/stripe-billing/client';

export const dynamic = 'force-dynamic';

function accessResponse(
  status: Awaited<ReturnType<typeof getSubscriptionStatus>>,
  trialEligible: boolean,
  trialEndsAt?: string | null,
) {
  return proStatusResponseSchema.parse({
    active: status.active,
    ...(status.status !== undefined ? { status: status.status } : {}),
    ...(status.plan !== undefined ? { plan: status.plan } : {}),
    ...(status.monthly_amount !== undefined ? { monthlyAmount: status.monthly_amount } : {}),
    ...(status.current_period_end !== undefined
      ? { currentPeriodEnd: status.current_period_end }
      : {}),
    trialEligible,
    ...(trialEndsAt !== undefined ? { trialEndsAt } : {}),
  });
}

function holidayPurchaseResponse(
  purchase: NonNullable<Awaited<ReturnType<typeof prisma.proHolidayAnnualPurchase.findUnique>>>,
  trial: Awaited<ReturnType<typeof getProTrial>>,
  now: Date,
) {
  const trialActive = Boolean(
    trial &&
      trial.startedAt.getTime() <= purchase.paidAt.getTime() &&
      trial.endsAt.getTime() > purchase.paidAt.getTime() &&
      trial.endsAt.getTime() > now.getTime(),
  );
  if (trialActive && trial) {
    return proStatusResponseSchema.parse({
      active: true,
      status: 'trialing',
      plan: 'trial',
      currentPeriodEnd: trial.endsAt.toISOString(),
      trialEndsAt: trial.endsAt.toISOString(),
      proAccessEndsAt: purchase.accessEndsAt.toISOString(),
      trialEligible: false,
    });
  }
  if (isHolidayAnnualAccessActive(purchase.accessStartsAt, purchase.accessEndsAt, now)) {
    return proStatusResponseSchema.parse({
      active: true,
      status: 'one_time',
      plan: 'holiday_annual',
      currentPeriodEnd: purchase.accessEndsAt.toISOString(),
      proAccessEndsAt: purchase.accessEndsAt.toISOString(),
      trialEligible: false,
    });
  }
  return proStatusResponseSchema.parse({
    active: false,
    status: 'holiday_ended',
    plan: 'holiday_annual',
    currentPeriodEnd: purchase.accessEndsAt.toISOString(),
    proAccessEndsAt: purchase.accessEndsAt.toISOString(),
    trialEligible: false,
  });
}

export async function GET(request: Request) {
  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }

  if (isOwnerAccount(user as { role?: string | null })) {
    return NextResponse.json(
      proStatusResponseSchema.parse({ active: true, status: 'qa_pro', plan: 'owner' }),
    );
  }
  if (await isQaProBusiness(user.id)) {
    return NextResponse.json(
      proStatusResponseSchema.parse({ active: true, status: 'qa_pro', plan: 'qa_pro' }),
    );
  }

  let trial: Awaited<ReturnType<typeof getProTrial>> = null;
  let holidayPurchase: Awaited<ReturnType<typeof prisma.proHolidayAnnualPurchase.findUnique>> =
    null;
  let trialUsed = false;
  let trialFlagged = false;
  try {
    trial = await getProTrial(user.id);
    holidayPurchase = await prisma.proHolidayAnnualPurchase.findUnique({
      where: { userId: user.id },
    });
    trialUsed = await hasPreviousProTrial(user.id);
    trialFlagged = Boolean(
      await prisma.proTrialScreening.findUnique({
        where: { userId: user.id },
        select: { id: true },
      }),
    );
    const status = await getSubscriptionStatus({ email: user.email }).catch(() => null);
    if (status) {
      try {
        const visitorId = getVisitorIdFromHeaders(request.headers);
        const userAgent = request.headers.get('user-agent');
        const campaignAttribution = getCampaignAttributionFromHeaders(request.headers);
        if (visitorId || userAgent) {
          await recordProLifecycleEvent(user.id, status, visitorId, userAgent, campaignAttribution);
        } else {
          await recordProLifecycleEvent(user.id, status, undefined, undefined, campaignAttribution);
        }
      } catch {
        // Billing access must remain available when lifecycle telemetry is unavailable.
      }
    }
    if (status?.active) {
      const response = accessResponse(status, false);
      return NextResponse.json(
        proStatusResponseSchema.parse({
          ...response,
          ...(holidayPurchase
            ? { proAccessEndsAt: holidayPurchase.accessEndsAt.toISOString() }
            : {}),
        }),
      );
    }
    if (holidayPurchase) {
      return NextResponse.json(holidayPurchaseResponse(holidayPurchase, trial, new Date()));
    }
    if (trial && !trial.convertedAt && trial.endsAt.getTime() > Date.now()) {
      return NextResponse.json(
        proStatusResponseSchema.parse({
          active: true,
          status: 'trialing',
          plan: 'trial',
          currentPeriodEnd: trial.endsAt.toISOString(),
          trialEndsAt: trial.endsAt.toISOString(),
          trialEligible: false,
        }),
      );
    }
    if (trialFlagged) {
      return NextResponse.json(
        proStatusResponseSchema.parse({
          active: false,
          status: 'repeat_trial',
          trialEligible: false,
          trialFlagged: true,
          trialMessage: REPEAT_TRIAL_MESSAGE,
        }),
      );
    }
    if (trial) {
      return NextResponse.json(
        status
          ? accessResponse(status, false, trial.endsAt.toISOString())
          : proStatusResponseSchema.parse({
              active: false,
              status: 'trial_ended',
              plan: 'trial',
              currentPeriodEnd: trial.endsAt.toISOString(),
              trialEndsAt: trial.endsAt.toISOString(),
              trialEligible: false,
            }),
      );
    }
    return NextResponse.json(
      status
        ? accessResponse(status, !trialUsed)
        : proStatusResponseSchema.parse({
            active: false,
            status: 'unavailable',
            trialEligible: !trialUsed,
          }),
    );
  } catch {
    if (holidayPurchase) {
      return NextResponse.json(holidayPurchaseResponse(holidayPurchase, trial, new Date()));
    }
    if (trial) {
      return NextResponse.json(
        proStatusResponseSchema.parse({
          active: false,
          status: 'trial_ended',
          plan: 'trial',
          currentPeriodEnd: trial.endsAt.toISOString(),
          trialEndsAt: trial.endsAt.toISOString(),
          trialEligible: false,
        }),
      );
    }
    if (trialFlagged) {
      return NextResponse.json(
        proStatusResponseSchema.parse({
          active: false,
          status: 'repeat_trial',
          trialEligible: false,
          trialFlagged: true,
          trialMessage: REPEAT_TRIAL_MESSAGE,
        }),
      );
    }
    return NextResponse.json(
      proStatusResponseSchema.parse({
        active: false,
        status: 'unavailable',
        trialEligible: !trialUsed,
      }),
    );
  }
}
