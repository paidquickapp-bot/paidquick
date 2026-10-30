// @polsia:user-owned — trial signup preflight for email and repeat-trial signals.

import 'server-only';

import { NextResponse } from 'next/server';
import {
  checkTrialEligibility,
  DISPOSABLE_EMAIL_MESSAGE,
  REPEAT_TRIAL_MESSAGE,
} from '@/lib/business/pro-trial-eligibility';
import {
  trialEligibilityRequestSchema,
  trialEligibilityResponseSchema,
} from '@/lib/contracts/pro-trial';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = trialEligibilityRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Enter a valid email address to check trial eligibility.' },
      { status: 400 },
    );
  }

  try {
    const { email, ...signals } = parsed.data;
    const eligibility = await checkTrialEligibility({ email, signals, headers: request.headers });
    const message =
      eligibility.status === 'repeat_trial'
        ? REPEAT_TRIAL_MESSAGE
        : eligibility.status === 'disposable_email'
          ? DISPOSABLE_EMAIL_MESSAGE
          : undefined;
    return NextResponse.json(
      trialEligibilityResponseSchema.parse({
        status: eligibility.status,
        ...(message ? { message } : {}),
      }),
    );
  } catch {
    return NextResponse.json(
      { error: 'Trial eligibility could not be checked. Please try again.' },
      { status: 503 },
    );
  }
}
