// @polsia:user-owned — delayed, authenticated checkout verification.

import 'server-only';

import { NextResponse } from 'next/server';
import { getBillingStatus } from '@/lib/business/billing-status';
import {
  isHolidayAnnualAccessActive,
  isProYearlyPrepaidCheckoutName,
  PRO_YEARLY_PRICE_USD,
} from '@/lib/business/pro';
import { grantHolidayAnnualPurchase } from '@/lib/business/pro-holiday-purchase';
import { getProTrial } from '@/lib/business/pro-trial';
import {
  getCampaignAttributionFromHeaders,
  getVisitorIdFromHeaders,
  recordProLifecycleEvent,
} from '@/lib/business/product-events';
import { proSessionIdSchema, proVerifyResponseSchema } from '@/lib/contracts/pro';
import { requireAuth, type SessionUser } from '@/lib/require-auth';
import { verifyCheckoutSession } from '@/lib/stripe-billing/client';

export const dynamic = 'force-dynamic';

function accessResponse(status: Awaited<ReturnType<typeof getBillingStatus>>) {
  return {
    active: status.active,
    ...(status.status !== undefined ? { status: status.status } : {}),
    ...(status.plan !== undefined ? { plan: status.plan } : {}),
    ...(status.monthly_amount !== undefined ? { monthlyAmount: status.monthly_amount } : {}),
    ...(status.current_period_end !== undefined
      ? { currentPeriodEnd: status.current_period_end }
      : {}),
  };
}

export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get('session_id');
  const parsed = proSessionIdSchema.safeParse({ session_id: sessionId });
  if (!parsed.success) {
    return NextResponse.json({ error: 'A valid checkout session is required.' }, { status: 400 });
  }

  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }

  try {
    const verification = await verifyCheckoutSession({ sessionId: parsed.data.session_id });
    if (!verification.verified) {
      return NextResponse.json(proVerifyResponseSchema.parse({ active: false, state: 'pending' }));
    }

    const customerEmail = verification.payment?.customer_email?.toLowerCase();
    if (!customerEmail || customerEmail !== user.email.toLowerCase()) {
      return NextResponse.json(
        { error: 'This checkout does not belong to this account.' },
        { status: 403 },
      );
    }

    if (verification.payment && isProYearlyPrepaidCheckoutName(verification.payment.product_name)) {
      const grossAmountUsd = verification.payment.gross_amount_usd;
      if (
        grossAmountUsd === null ||
        grossAmountUsd === undefined ||
        Math.round(grossAmountUsd * 100) !== PRO_YEARLY_PRICE_USD * 100
      ) {
        return NextResponse.json(
          { error: 'The prepaid Pro year payment amount could not be confirmed.' },
          { status: 409 },
        );
      }

      const parsedPaidAt = verification.payment.paid_at
        ? new Date(verification.payment.paid_at)
        : new Date();
      const paidAt = Number.isNaN(parsedPaidAt.getTime()) ? new Date() : parsedPaidAt;
      const purchase = await grantHolidayAnnualPurchase({
        userId: user.id,
        checkoutSessionId: parsed.data.session_id,
        paidAt,
      });
      const now = new Date();
      const trial = await getProTrial(user.id);
      const trialActive = Boolean(
        trial &&
          trial.startedAt.getTime() <= purchase.paidAt.getTime() &&
          trial.endsAt.getTime() > now.getTime(),
      );
      const active =
        trialActive ||
        isHolidayAnnualAccessActive(purchase.accessStartsAt, purchase.accessEndsAt, now);
      return NextResponse.json(
        proVerifyResponseSchema.parse({
          active,
          status: trialActive ? 'trialing' : 'one_time',
          plan: trialActive ? 'trial' : 'holiday_annual',
          currentPeriodEnd: trialActive
            ? trial?.endsAt.toISOString()
            : purchase.accessEndsAt.toISOString(),
          trialEndsAt: trialActive ? trial?.endsAt.toISOString() : undefined,
          proAccessEndsAt: purchase.accessEndsAt.toISOString(),
          state: active ? 'confirmed' : 'inactive',
        }),
      );
    }

    const status = await getBillingStatus({ email: user.email });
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
      // Checkout verification must remain available when lifecycle telemetry is unavailable.
    }
    const state = status.active
      ? 'confirmed'
      : status.status && status.status !== 'not_found'
        ? 'inactive'
        : 'pending';
    return NextResponse.json(proVerifyResponseSchema.parse({ ...accessResponse(status), state }));
  } catch {
    return NextResponse.json(
      { error: 'Checkout verification is temporarily unavailable.' },
      { status: 503 },
    );
  }
}
