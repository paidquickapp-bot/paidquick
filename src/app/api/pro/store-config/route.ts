// @polsia:user-owned — public RevenueCat SDK keys for the phone apps (safe to expose; they can
// only start purchases, not read other users or grant access).

import { NextResponse } from 'next/server';
import { STORE_PRO_ENTITLEMENT } from '@/lib/business/store-subscriptions';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({
    ios: process.env.REVENUECAT_IOS_PUBLIC_KEY?.trim() || null,
    android: process.env.REVENUECAT_ANDROID_PUBLIC_KEY?.trim() || null,
    entitlement: STORE_PRO_ENTITLEMENT,
  });
}
