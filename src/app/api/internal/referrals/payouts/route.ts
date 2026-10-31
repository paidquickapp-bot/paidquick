// @polsia:user-owned — cron-secret endpoint: monthly referral payouts (acts only on the 1st, UTC).
import 'server-only';

import { NextResponse } from 'next/server';
import { runReferralPayouts } from '@/lib/business/referrals-payouts';
import { isAuthorizedCronRequest } from '@/lib/internal-cron';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const result = await runReferralPayouts();
    return NextResponse.json({
      periodKey: result.periodKey,
      skipped: result.skipped ?? null,
      outcomes: result.outcomes.map((outcome) => outcome.status),
    });
  } catch {
    return NextResponse.json({ error: 'Referral payouts failed.' }, { status: 502 });
  }
}
