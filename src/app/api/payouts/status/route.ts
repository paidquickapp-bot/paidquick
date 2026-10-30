// @polsia:user-owned — truthful payout capability status surface.
import 'server-only';

import { NextResponse } from 'next/server';
import { requireProAccess } from '@/lib/business/pro-access';
import { payoutStatusResponseSchema } from '@/lib/contracts/invoice-payments';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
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
        'Freelancer payout connections are not available in the current PaidQuick payment contract.',
      onboardingUrl: null,
    }),
  );
}
