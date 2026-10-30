// @polsia:user-owned — reserved payout onboarding seam.
import 'server-only';

import { NextResponse } from 'next/server';
import { requireProAccess } from '@/lib/business/pro-access';
import { payoutStatusResponseSchema } from '@/lib/contracts/invoice-payments';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  return NextResponse.json(
    payoutStatusResponseSchema.parse({
      available: false,
      status: 'unavailable',
      message:
        'Connect payouts will be available when the platform exposes freelancer onboarding for this app.',
      onboardingUrl: null,
    }),
    { status: 503 },
  );
}
