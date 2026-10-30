// @polsia:user-owned — authenticated PaidQuick Pro checkout.

import 'server-only';

import { NextResponse } from 'next/server';
import {
  getProTrialPeriodDays,
  isHolidayDealAvailable,
  PRO_CANONICAL_ORIGIN,
  PRO_HOLIDAY_ANNUAL_AMOUNT_USD,
  PRO_HOLIDAY_ANNUAL_ONE_TIME_LABEL,
  PRO_PATH,
  PRO_PLANS,
  PRO_PRODUCT_NAME,
  PRO_SUCCESS_PATH,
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

  const holidayDeal = parsedRequest.data.holidayDeal;
  const holidayAnnualOneTime = holidayDeal && parsedRequest.data.plan === 'annual';
  if (holidayDeal && !isHolidayDealAvailable()) {
    return NextResponse.json(
      { error: 'The Holiday Deal ended on Dec 31, 2026 at 11:59 PM ET.' },
      { status: 410 },
    );
  }
  let continuationTrialDays: number | null = null;
  let holidayRenewalEndsAt: Date | null = null;
  if (parsedRequest.data.continueHolidayAnnual) {
    const purchase = await prisma.proHolidayAnnualPurchase.findUnique({
      where: { userId: user.id },
      select: { accessEndsAt: true },
    });
    if (!purchase) {
      return NextResponse.json(
        { error: 'A Holiday annual purchase is required to use this renewal checkout.' },
        { status: 409 },
      );
    }
    holidayRenewalEndsAt = purchase.accessEndsAt;
    continuationTrialDays = getProTrialPeriodDays(purchase.accessEndsAt);
  }
  if (holidayAnnualOneTime) {
    const existingPurchase = await prisma.proHolidayAnnualPurchase.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (existingPurchase) {
      return NextResponse.json(
        { error: 'This account already has a Holiday annual purchase.' },
        { status: 409 },
      );
    }
  }

  if (holidayAnnualOneTime) {
    // This fixed-price checkout is deliberately one-time: no recurring plan,
    // trial schedule, coupon, or buyer-entered promotion code is sent.
    try {
      const checkout = await createCheckoutSession({
        amountUsd: PRO_HOLIDAY_ANNUAL_AMOUNT_USD,
        name: PRO_HOLIDAY_ANNUAL_ONE_TIME_LABEL,
        allowPromotionCodes: false,
        customerEmail: user.email,
        metadata: {
          pro_plan: 'annual',
          pro_offer: 'holiday_2026',
          pro_offer_type: 'one_time',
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
    const plan = PRO_PLANS[parsedRequest.data.plan];
    const checkoutName = holidayDeal
      ? `${PRO_PRODUCT_NAME} — Holiday Deal monthly`
      : `${PRO_PRODUCT_NAME} — ${plan.name.replace(`${PRO_PRODUCT_NAME} `, '')}`;
    const checkout = await createCheckoutSession({
      amountUsd: holidayDeal ? 5 : plan.amountUsd,
      name: checkoutName,
      recurring: { interval: plan.interval },
      ...(continuationTrialDays !== null
        ? { trialPeriodDays: continuationTrialDays }
        : trialPeriodDays !== null
          ? { trialPeriodDays }
          : {}),
      customerEmail: user.email,
      metadata: {
        pro_plan: parsedRequest.data.plan,
        ...(holidayDeal ? { pro_offer: 'holiday_2026' } : {}),
        ...(parsedRequest.data.continueHolidayAnnual
          ? { pro_continuation: 'holiday_annual_one_time' }
          : {}),
        ...(holidayRenewalEndsAt
          ? { pro_continuation_starts_at: holidayRenewalEndsAt.toISOString() }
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
