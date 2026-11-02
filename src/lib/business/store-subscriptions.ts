// @polsia:user-owned — PaidQuick Pro bought in the iPhone/Android apps (Apple / Google Play),
// via RevenueCat. RevenueCat's app user id is the PaidQuick user id (set by the app at purchase).
//
// Server env:
//   REVENUECAT_SECRET_API_KEY  RevenueCat secret key (v1 REST, read subscribers)
//   REVENUECAT_WEBHOOK_AUTH    the Authorization value set on the RevenueCat webhook
//   REVENUECAT_IOS_PUBLIC_KEY / REVENUECAT_ANDROID_PUBLIC_KEY  public SDK keys for the apps
import 'server-only';

import { prisma } from '@/lib/db';
import type { SubscriptionStatusResult } from '@/lib/stripe-billing/schema';

/** RevenueCat entitlement identifier that unlocks PaidQuick Pro. */
export const STORE_PRO_ENTITLEMENT = 'pro';

export type StoreName = 'app_store' | 'play_store';

const STORE_LABEL: Record<StoreName, string> = {
  app_store: 'App Store',
  play_store: 'Google Play',
};

export function storePlanLabel(store: string): string {
  return `PaidQuick Pro — ${STORE_LABEL[store as StoreName] ?? 'app store'}`;
}

export function isStorePlanLabel(plan: string | null | undefined): StoreName | null {
  if (!plan) return null;
  if (plan.endsWith('App Store')) return 'app_store';
  if (plan.endsWith('Google Play')) return 'play_store';
  return null;
}

type RevenueCatSubscriber = {
  subscriber?: {
    entitlements?: Record<
      string,
      { expires_date?: string | null; product_identifier?: string | null } | undefined
    >;
    subscriptions?: Record<
      string,
      | {
          store?: string | null;
          expires_date?: string | null;
          unsubscribe_detected_at?: string | null;
          is_sandbox?: boolean | null;
        }
      | undefined
    >;
  };
};

export type StoreEntitlement = {
  active: boolean;
  store: StoreName;
  productId: string;
  expiresAt: Date | null;
  willRenew: boolean;
  environment: 'PRODUCTION' | 'SANDBOX';
};

function normalizeStore(value: string | null | undefined): StoreName | null {
  if (value === 'app_store' || value === 'mac_app_store') return 'app_store';
  if (value === 'play_store') return 'play_store';
  return null;
}

/** Reads the Pro entitlement out of a RevenueCat v1 subscriber response. */
export function entitlementFromSubscriber(
  body: RevenueCatSubscriber,
  now = new Date(),
): StoreEntitlement | null {
  const entitlement = body.subscriber?.entitlements?.[STORE_PRO_ENTITLEMENT];
  const productId = entitlement?.product_identifier;
  if (!entitlement || !productId) return null;
  const subscription = body.subscriber?.subscriptions?.[productId];
  const store = normalizeStore(subscription?.store);
  if (!store) return null;
  const expiresAt = entitlement.expires_date ? new Date(entitlement.expires_date) : null;
  return {
    active: expiresAt === null || expiresAt.getTime() > now.getTime(),
    store,
    productId,
    expiresAt,
    willRenew: !subscription?.unsubscribe_detected_at,
    environment: subscription?.is_sandbox ? 'SANDBOX' : 'PRODUCTION',
  };
}

async function fetchSubscriber(appUserId: string): Promise<RevenueCatSubscriber | null> {
  const key = process.env.REVENUECAT_SECRET_API_KEY?.trim();
  if (!key) return null;
  const response = await fetch(
    `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(appUserId)}`,
    { headers: { authorization: `Bearer ${key}`, accept: 'application/json' }, cache: 'no-store' },
  );
  if (!response.ok) throw new Error(`RevenueCat subscriber lookup failed (${response.status}).`);
  return (await response.json()) as RevenueCatSubscriber;
}

/**
 * Asks RevenueCat for the user's current Pro entitlement and stores it. Never trusts the app:
 * the app only says "check me now". Returns the stored state (or null when there is none).
 */
export async function syncStoreSubscription(userId: string, eventType?: string) {
  const body = await fetchSubscriber(userId);
  if (!body) return prisma.storeSubscription.findUnique({ where: { userId } });
  const entitlement = entitlementFromSubscriber(body);
  if (!entitlement) {
    // No store entitlement (never bought, or refunded): keep any history but mark inactive.
    return prisma.storeSubscription
      .update({
        where: { userId },
        data: {
          active: false,
          syncedAt: new Date(),
          ...(eventType ? { lastEventType: eventType } : {}),
        },
      })
      .catch(() => null);
  }
  const data = {
    store: entitlement.store,
    productId: entitlement.productId,
    active: entitlement.active,
    willRenew: entitlement.willRenew,
    expiresAt: entitlement.expiresAt,
    environment: entitlement.environment,
    syncedAt: new Date(),
    ...(eventType ? { lastEventType: eventType } : {}),
  };
  return prisma.storeSubscription.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
}

/** Store-bought Pro for this email, shaped like the Stripe status; null when there is none. */
export async function getStoreSubscriptionStatus(
  email: string,
  now = new Date(),
): Promise<SubscriptionStatusResult | null> {
  const user = await prisma.user.findFirst({
    where: { email: { equals: email.trim(), mode: 'insensitive' } },
    select: { id: true },
  });
  if (!user) return null;
  const subscription = await prisma.storeSubscription.findUnique({ where: { userId: user.id } });
  if (!subscription?.active) return null;
  if (subscription.expiresAt && subscription.expiresAt.getTime() <= now.getTime()) return null;
  return {
    active: true,
    status: 'active',
    plan: storePlanLabel(subscription.store),
    current_period_end: subscription.expiresAt?.toISOString() ?? null,
    customer_email: email,
  };
}
