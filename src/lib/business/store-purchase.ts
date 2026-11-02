// @polsia:user-owned — Pro purchases inside the iPhone/Android apps through Apple / Google Play,
// using the RevenueCat Capacitor plugin that ships in the app (mobile/package.json).
// Website code reaches it through the Capacitor bridge the app injects (window.Capacitor).
'use client';

import { z } from 'zod';
import { apiFetch } from '@/lib/api-client';
import { nativeAppPlatform } from '@/lib/business/native-app';

export type StoreProduct = { title: string; priceString: string; identifier: string };
export type StorePackage = {
  identifier: string;
  packageType: string;
  product: StoreProduct;
};
type Offerings = {
  current?: { monthly?: StorePackage | null; annual?: StorePackage | null } | null;
};

type PurchasesPlugin = {
  configure: (options: { apiKey: string; appUserID?: string | null }) => Promise<void>;
  isConfigured?: () => Promise<{ isConfigured: boolean }>;
  logIn: (options: { appUserID: string }) => Promise<unknown>;
  getAppUserID: () => Promise<{ appUserID: string }>;
  getOfferings: () => Promise<Offerings>;
  purchasePackage: (options: { aPackage: StorePackage }) => Promise<unknown>;
  restorePurchases: () => Promise<unknown>;
};

const storeConfigSchema = z.object({
  ios: z.string().nullable(),
  android: z.string().nullable(),
  entitlement: z.string(),
});
const storeSyncSchema = z.object({
  active: z.boolean(),
  store: z.string().nullable(),
  expiresAt: z.string().nullable(),
});

export class StorePurchaseUnavailable extends Error {}

function plugin(): PurchasesPlugin | null {
  const candidate = window.Capacitor?.Plugins?.Purchases as PurchasesPlugin | undefined;
  return candidate && typeof candidate.purchasePackage === 'function' ? candidate : null;
}

/** True when this is the phone app and its build includes store purchases. */
export function storePurchasesAvailable(): boolean {
  return nativeAppPlatform() !== null && plugin() !== null;
}

let configuredFor: string | null = null;

async function ready(userId: string): Promise<PurchasesPlugin> {
  const purchases = plugin();
  const platform = nativeAppPlatform();
  if (!purchases || !platform)
    throw new StorePurchaseUnavailable('Store purchases are not available.');
  if (configuredFor === userId) return purchases;
  const config = await apiFetch('/api/pro/store-config', { schema: storeConfigSchema });
  const apiKey = platform === 'ios' ? config.ios : config.android;
  if (!apiKey) throw new StorePurchaseUnavailable('Store purchases are not set up yet.');
  const already = purchases.isConfigured ? (await purchases.isConfigured()).isConfigured : false;
  if (already) {
    const current = await purchases.getAppUserID();
    if (current.appUserID !== userId) await purchases.logIn({ appUserID: userId });
  } else {
    await purchases.configure({ apiKey, appUserID: userId });
  }
  configuredFor = userId;
  return purchases;
}

/** The monthly and yearly Pro packages with the store's own localized prices. */
export async function loadStorePackages(userId: string) {
  const purchases = await ready(userId);
  const offerings = await purchases.getOfferings();
  return {
    monthly: offerings.current?.monthly ?? null,
    annual: offerings.current?.annual ?? null,
  };
}

function wasCancelled(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as { userCancelled?: unknown; code?: unknown; message?: unknown };
  return (
    record.userCancelled === true ||
    record.code === '1' ||
    record.code === 1 ||
    (typeof record.message === 'string' && /cancel/i.test(record.message))
  );
}

async function syncWithServer() {
  return apiFetch('/api/pro/store-sync', { method: 'POST', schema: storeSyncSchema });
}

/** Shows Apple's / Google's purchase sheet. Resolves 'active', 'cancelled', or 'pending'. */
export async function purchaseStorePackage(
  userId: string,
  aPackage: StorePackage,
): Promise<'active' | 'cancelled' | 'pending'> {
  const purchases = await ready(userId);
  try {
    await purchases.purchasePackage({ aPackage });
  } catch (error) {
    if (wasCancelled(error)) return 'cancelled';
    throw error;
  }
  // The receipt reaches RevenueCat first; give the server a couple of tries to see it.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const sync = await syncWithServer().catch(() => null);
    if (sync?.active) return 'active';
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  return 'pending';
}

/** "Restore purchases" (required by Apple). Resolves true when Pro is active afterwards. */
export async function restoreStorePurchases(userId: string): Promise<boolean> {
  const purchases = await ready(userId);
  await purchases.restorePurchases();
  const sync = await syncWithServer();
  return sync.active;
}

/** Opens the phone's own subscription settings (cancel, change plan). */
export function storeSubscriptionSettingsUrl(store: 'app_store' | 'play_store'): string {
  return store === 'app_store'
    ? 'https://apps.apple.com/account/subscriptions'
    : 'https://play.google.com/store/account/subscriptions?package=com.paidquickapp.app';
}
