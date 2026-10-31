// @polsia:user-owned — admin-only "Run payouts now" (same idempotent monthly logic as the job).
import 'server-only';

import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { runReferralPayouts } from '@/lib/business/referrals-payouts';
import { adminReferralPayoutRunResponseSchema } from '@/lib/contracts/referrals';

export const dynamic = 'force-dynamic';

export async function POST() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const result = await runReferralPayouts({ force: true });
    const errors = result.outcomes.flatMap((outcome) =>
      outcome.status === 'failed' ? [outcome.error] : [],
    );
    return NextResponse.json(
      adminReferralPayoutRunResponseSchema.parse({
        periodKey: result.periodKey,
        paid: result.outcomes.filter((outcome) => outcome.status === 'paid').length,
        failed: errors.length,
        skipped: result.outcomes.filter(
          (outcome) => outcome.status !== 'paid' && outcome.status !== 'failed',
        ).length,
        errors: errors.slice(0, 10),
      }),
    );
  } catch {
    return NextResponse.json({ error: 'Payout run failed.' }, { status: 502 });
  }
}
