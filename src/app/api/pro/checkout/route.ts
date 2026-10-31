// @polsia:user-owned — authenticated PaidQuick Pro checkout.

import 'server-only';

import { NextResponse } from 'next/server';
import {
  canBuyAnotherProYear,
  formatProDate,
  getProTrialPeriodDays,
  PRO_CANONICAL_ORIGIN,
  PRO_PATH,
  PRO_PLANS,
  PRO_SUCCESS_PATH,
  PRO_YEARLY_RENEWAL_WINDOW_DAYS,
} from '@/lib/business/pro';
import { getProTrial } from '@/lib/business/pro-trial';
import { proCheckoutRequestSchema, proCheckoutResponseSchema } from '@/lib/contracts/pro';
import { prisma } from '@/lib/db';
import { requireAuth, type SessionUser } from '@/lib/require-auth';
import {
  createCheckoutSession,
  StripeBillingConfigurationError,
  StripeBillingNotEnabledError,
  StripeBillingOnboardingError,
} from '@/lib/stripe-billing/client';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }

  const qaAccount = await prisma.qaUserAccount.findUnique({ where: { userId: user.id } });
  if (qaAccount?.kind === 'pro_business') {
    return NextResponse.json(
      { error: 'QA Pro access does not use Stripe checkout.' },
      { status: 409 },
    );
  }

  const trial = await getProTrial(user.id);
  const trialPeriodDays = trial ? getProTrialPeriodDays(trial.endsAt) : null;

  let rawBody: unknown = {};
  try {
    const body = await request.text();
    if (body.trim()) rawBody = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'Invalid checkout plan.' }, { status: 400 });
  }

  const parsedRequest = proCheckoutRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    return NextResponse.json({ error: 'Invalid checkout plan.' }, { status: 400 });
  }

  // Plan alone decides the price: 'monthly' is always the $5/month subscription and
  // 'annual' is always the $39 one-time prepaid year. The legacy holidayDeal flag is
  // accepted for older clients but no longer changes anything.
  const prepaidYear = parsedRequest.data.plan === 'annual';
  const existingPurchase = await prisma.proHolidayAnnualPurchase.findUnique({
    where: { userId: user.id },
    select: { accessEndsAt: true },
  });

  let continuationTrialDays: number | null = null;
  let prepaidYearEndsAt: Date | null = null;
  if (parsedRequest.data.continueHolidayAnnual && !existingPurchase) {
    return NextResponse.json(
      { error: 'A prepaid Pro year is required to use this renewal checkout.' },
      { status: 409 },
    );
  }
  if (prepaidYear && existingPurchase && !canBuyAnotherProYear(existingPurchase.accessEndsAt)) {
    const endsOn = formatProDate(existingPurchase.accessEndsAt) ?? 'its end date';
    return NextResponse.json(
      {
        error: `Your prepaid Pro year runs until ${endsOn}. You can buy your next year within ${PRO_YEARLY_RENEWAL_WINDOW_DAYS} days of that date.`,
      },
      { status: 409 },
    );
  }
  if (!prepaidYear && existingPurchase && existingPurchase.accessEndsAt.getTime() > Date.now()) {
    // Switching to monthly while a prepaid year is still running: billing starts when it ends.
    prepaidYearEndsAt = existingPurchase.accessEndsAt;
    continuationTrialDays = getProTrialPeriodDays(existingPurchase.accessEndsAt);
  }

  if (prepaidYear) {
    // This fixed-price checkout is deliberately one-time: no recurring plan,
    // trial schedule, coupon, or buyer-entered promotion code is sent.
    try {
      const checkout = await createCheckoutSession({
        amountUsd: PRO_PLANS.annual.amountUsd,
        name: PRO_PLANS.annual.checkoutName,
        allowPromotionCodes: false,
        customerEmail: user.email,
        metadata: {
          pro_plan: 'annual',
          pro_offer: 'yearly_prepaid',
          pro_offer_type: 'one_time',
          ...(existingPurchase
            ? { pro_renewal_of_access_ending_at: existingPurchase.accessEndsAt.toISOString() }
            : {}),
          ...(trial ? { app_trial_ends_at: trial.endsAt.toISOString() } : {}),
        },
        successUrl: `${PRO_CANONICAL_ORIGIN}${PRO_SUCCESS_PATH}?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${PRO_CANONICAL_ORIGIN}${PRO_PATH}?checkout=cancelled`,
      });
      return NextResponse.json(proCheckoutResponseSchema.parse({ url: checkout.url }));
    } catch (error) {
      if (error instanceof StripeBillingNotEnabledError) {
        return NextResponse.json(
          { error: 'Payments are not enabled for this business yet.' },
          { status: 503 },
        );
      }
      if (error instanceof StripeBillingOnboardingError) {
        return NextResponse.json(
          { error: 'Payments setup is not complete for this business yet.' },
          { status: 503 },
        );
      }
      if (error instanceof StripeBillingConfigurationError) {
        return NextResponse.json(
          { error: 'Payments configuration is not available for this business yet.' },
          { status: 503 },
        );
      }
      return NextResponse.json({ error: 'Unable to start checkout right now.' }, { status: 500 });
    }
  }

  try {
    const plan = PRO_PLANS.monthly;
    const checkout = await createCheckoutSession({
      amountUsd: plan.amountUsd,
      name: plan.checkoutName,
      recurring: { interval: plan.interval },
      ...(continuationTrialDays !== null
        ? { trialPeriodDays: continuationTrialDays }
        : trialPeriodDays !== null
          ? { trialPeriodDays }
          : {}),
      customerEmail: user.email,
      metadata: {
        pro_plan: 'monthly',
        ...(prepaidYearEndsAt
          ? {
              pro_continuation: 'holiday_annual_one_time',
              pro_continuation_starts_at: prepaidYearEndsAt.toISOString(),
            }
          : trialPeriodDays !== null && trial
            ? { app_trial_ends_at: trial.endsAt.toISOString() }
            : {}),
      },
      successUrl: `${PRO_CANONICAL_ORIGIN}${PRO_SUCCESS_PATH}?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${PRO_CANONICAL_ORIGIN}${PRO_PATH}?checkout=cancelled`,
    });

    return NextResponse.json(proCheckoutResponseSchema.parse({ url: checkout.url }));
  } catch (error) {
    if (error instanceof StripeBillingNotEnabledError) {
      return NextResponse.json(
        { error: 'Payments are not enabled for this business yet.' },
        { status: 503 },
      );
    }
    if (error instanceof StripeBillingOnboardingError) {
      return NextResponse.json(
        { error: 'Payments setup is not complete for this business yet.' },
        { status: 503 },
      );
    }
    if (error instanceof StripeBillingConfigurationError) {
      return NextResponse.json(
        { error: 'Payments configuration is not available for this business yet.' },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: 'Unable to start checkout right now.' }, { status: 500 });
  }
}
