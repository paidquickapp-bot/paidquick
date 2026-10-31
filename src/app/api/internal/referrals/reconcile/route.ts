// @polsia:user-owned — cron-secret endpoint: poll Stripe events into the referral earnings ledger.
import 'server-only';

import { NextResponse } from 'next/server';
import { reconcileReferralEarnings } from '@/lib/business/referrals-earnings';
import { isAuthorizedCronRequest } from '@/lib/internal-cron';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    return NextResponse.json(await reconcileReferralEarnings());
  } catch {
    return NextResponse.json({ error: 'Referral reconciliation failed.' }, { status: 502 });
  }
}
