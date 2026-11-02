// @polsia:user-owned — called by the phone app right after a purchase or "Restore purchases":
// re-reads the signed-in user's App Store / Google Play Pro entitlement from RevenueCat.

import 'server-only';

import { NextResponse } from 'next/server';
import { syncStoreSubscription } from '@/lib/business/store-subscriptions';
import { requireAuth, type SessionUser } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let user: SessionUser;
  try {
    user = await requireAuth(request);
  } catch (response) {
    return response as Response;
  }
  try {
    const subscription = await syncStoreSubscription(user.id, 'APP_SYNC');
    const active = Boolean(
      subscription?.active &&
        (!subscription.expiresAt || subscription.expiresAt.getTime() > Date.now()),
    );
    return NextResponse.json({
      active,
      store: subscription?.store ?? null,
      expiresAt: subscription?.expiresAt?.toISOString() ?? null,
    });
  } catch {
    return NextResponse.json(
      { error: 'Could not check your purchase right now. Please try again.' },
      { status: 503 },
    );
  }
}
