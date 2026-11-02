// @polsia:user-owned — RevenueCat webhook: App Store / Google Play Pro purchases, renewals,
// cancellations, refunds and expirations. Each delivery only triggers a fresh lookup of the
// user's entitlement from RevenueCat, so out-of-order or repeated events can't grant access.

import 'server-only';

import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { syncStoreSubscription } from '@/lib/business/store-subscriptions';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

type RevenueCatEvent = {
  id?: string;
  type?: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  store?: string;
  product_id?: string;
};

function authorized(header: string | null): boolean {
  const expected = process.env.REVENUECAT_WEBHOOK_AUTH?.trim();
  if (!expected || !header) return false;
  const given = header.replace(/^Bearer\s+/i, '').trim();
  const want = expected.replace(/^Bearer\s+/i, '').trim();
  const a = Buffer.from(given);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!authorized(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let event: RevenueCatEvent | undefined;
  try {
    event = ((await request.json()) as { event?: RevenueCatEvent }).event;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (!event?.id || !event.type) {
    return NextResponse.json({ error: 'Missing event' }, { status: 400 });
  }
  if (event.type === 'TEST') return NextResponse.json({ ok: true, test: true });

  // The app logs in to RevenueCat with the PaidQuick user id; aliases cover transfers.
  const candidates = [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? [])]
    .filter((value): value is string => Boolean(value) && !value?.startsWith('$RCAnonymousID'))
    .slice(0, 10);
  const user = candidates.length
    ? await prisma.user.findFirst({ where: { id: { in: candidates } }, select: { id: true } })
    : null;

  try {
    await prisma.storeSubscriptionEvent.create({
      data: {
        id: event.id,
        userId: user?.id ?? null,
        type: event.type,
        store: event.store ?? null,
        productId: event.product_id ?? null,
      },
    });
  } catch {
    // Already handled this delivery.
    return NextResponse.json({ ok: true, duplicate: true });
  }

  if (!user) return NextResponse.json({ ok: true, user: 'not_found' });

  try {
    await syncStoreSubscription(user.id, event.type);
  } catch {
    // Let RevenueCat retry later.
    await prisma.storeSubscriptionEvent.delete({ where: { id: event.id } }).catch(() => undefined);
    return NextResponse.json({ error: 'Sync failed' }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
