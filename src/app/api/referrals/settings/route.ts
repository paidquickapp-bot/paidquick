// @polsia:user-owned — referrer preferences: payout method (cash / Pro credit) and share language.
import 'server-only';

import { NextResponse } from 'next/server';
import { getOrCreateReferralCode } from '@/lib/business/referrals';
import { setPreferredPayoutMethod } from '@/lib/business/referrals-payouts';
import { referralSettingsRequestSchema } from '@/lib/contracts/referrals';
import { prisma } from '@/lib/db';
import { requireAuth, type SessionUser } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid settings.' }, { status: 400 });
  }
  const parsed = referralSettingsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid settings.' }, { status: 400 });
  }

  try {
    if (parsed.data.preferredMethod) {
      await setPreferredPayoutMethod(user.id, parsed.data.preferredMethod);
    }
    if (parsed.data.language) {
      const code = await getOrCreateReferralCode(user.id, { name: user.name });
      await prisma.referralCode.update({
        where: { id: code.id },
        data: { language: parsed.data.language },
      });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to save your settings.' }, { status: 503 });
  }
}
