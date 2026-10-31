// @polsia:user-owned — "Set up payouts": Stripe Connect Express onboarding for referral cash.
import 'server-only';

import { NextResponse } from 'next/server';
import {
  ReferralConnectUnavailableError,
  startPayoutOnboarding,
} from '@/lib/business/referrals-payouts';
import { referralConnectResponseSchema } from '@/lib/contracts/referrals';
import { requireAuth, type SessionUser } from '@/lib/require-auth';
import { StripeBillingConfigurationError } from '@/lib/stripe-billing/client';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }

  try {
    const url = await startPayoutOnboarding({ id: user.id, email: user.email });
    return NextResponse.json(referralConnectResponseSchema.parse({ url }));
  } catch (error) {
    if (error instanceof ReferralConnectUnavailableError) {
      return NextResponse.json(
        { error: error.message, code: 'connect_not_enabled' },
        { status: 503 },
      );
    }
    if (error instanceof StripeBillingConfigurationError) {
      return NextResponse.json(
        { error: 'Cash payouts are being set up — your balance is safe.' },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: 'Could not start payout setup right now. Please try again.' },
      { status: 502 },
    );
  }
}
