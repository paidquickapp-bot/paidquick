// @polsia:user-owned — start a one-time PaidQuick Pro trial without checkout.

import 'server-only';

import { NextResponse } from 'next/server';
import { isQaProBusiness } from '@/lib/business/pro-access';
import { getProTrial, startProTrialForUser } from '@/lib/business/pro-trial';
import {
  DISPOSABLE_EMAIL_MESSAGE,
  REPEAT_TRIAL_MESSAGE,
} from '@/lib/business/pro-trial-eligibility';
import { proStatusResponseSchema } from '@/lib/contracts/pro';
import { trialSignalValuesSchema } from '@/lib/contracts/pro-trial';
import { requireAuth, type SessionUser } from '@/lib/require-auth';
import { getSubscriptionStatus } from '@/lib/stripe-billing/client';

export const dynamic = 'force-dynamic';

function trialResponse(endsAt: Date) {
  return proStatusResponseSchema.parse({
    active: endsAt.getTime() > Date.now(),
    status: endsAt.getTime() > Date.now() ? 'trialing' : 'trial_ended',
    plan: 'trial',
    currentPeriodEnd: endsAt.toISOString(),
    trialEndsAt: endsAt.toISOString(),
    trialEligible: false,
  });
}

export async function POST(request: Request) {
  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }

  if (await isQaProBusiness(user.id)) {
    return NextResponse.json(
      proStatusResponseSchema.parse({
        active: true,
        status: 'qa_pro',
        plan: 'qa_pro',
        trialEligible: false,
      }),
    );
  }

  let rawBody: unknown = {};
  try {
    const body = await request.text();
    if (body.trim()) rawBody = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'Invalid trial eligibility details.' }, { status: 400 });
  }
  const parsedSignals = trialSignalValuesSchema.safeParse(rawBody);
  if (!parsedSignals.success) {
    return NextResponse.json({ error: 'Invalid trial eligibility details.' }, { status: 400 });
  }

  try {
    const billing = await getSubscriptionStatus({ email: user.email });
    if (billing.active) {
      return NextResponse.json(
        proStatusResponseSchema.parse({
          active: true,
          status: billing.status,
          ...(billing.plan !== undefined ? { plan: billing.plan } : {}),
          ...(billing.current_period_end !== undefined
            ? { currentPeriodEnd: billing.current_period_end }
            : {}),
          trialEligible: false,
        }),
      );
    }
  } catch {
    // A no-card trial remains available when billing is not configured.
  }

  const existing = await getProTrial(user.id);
  if (existing) {
    if (existing.convertedAt) {
      return NextResponse.json(
        { error: 'Your trial has already converted. Choose a plan to continue Pro access.' },
        { status: 409 },
      );
    }
    const result = trialResponse(existing.endsAt);
    return result.active
      ? NextResponse.json(result)
      : NextResponse.json(
          { error: 'Your 7-day trial has ended. Choose a plan to resume Pro.' },
          { status: 409 },
        );
  }

  const result = await startProTrialForUser(user.id, parsedSignals.data, request.headers);
  if (result.disposable) {
    return NextResponse.json({ error: DISPOSABLE_EMAIL_MESSAGE }, { status: 400 });
  }
  if (result.flagged) {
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
  if (!result.trial) {
    return NextResponse.json(
      { error: 'Your Pro trial has already been used. Choose a plan to continue.' },
      { status: 409 },
    );
  }
  if (!result.created && result.trial.endsAt.getTime() <= Date.now()) {
    return NextResponse.json(
      { error: 'Your 7-day trial has ended. Choose a plan to resume Pro.' },
      { status: 409 },
    );
  }

  return NextResponse.json(trialResponse(result.trial.endsAt));
}
