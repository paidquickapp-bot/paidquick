// @polsia:user-owned — small hooks into the PaidQuick phone app shell (see /mobile).
//
// Pro is bought through Apple / Google Play on /app/pro (store-paywall.tsx); the website's Stripe
// Pro pages are swapped for it. When the user comes back to the app after a while (e.g. from the
// store's subscription settings), dashboard and Pro pages reload so plan changes show up.
'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { isNativeApp } from '@/lib/business/native-app';

type AppPlugin = {
  addListener: (
    event: 'appStateChange',
    callback: (state: { isActive: boolean }) => void,
  ) => Promise<{ remove: () => Promise<void> }> | { remove: () => Promise<void> };
};

const RELOAD_AFTER_MS = 20_000;

/** Website Pro pages (Stripe prices) are replaced by the store subscription screen in the apps. */
function isWebsiteProPage(pathname: string): boolean {
  return pathname === '/pro' || pathname === '/upgrade';
}

export function NativeAppBridge() {
  const pathname = usePathname();

  useEffect(() => {
    if (isNativeApp() && isWebsiteProPage(pathname)) window.location.replace('/app/pro');
  }, [pathname]);

  useEffect(() => {
    if (!isNativeApp()) return;
    document.documentElement.dataset.nativeApp = 'true';
    const app = window.Capacitor?.Plugins?.App as AppPlugin | undefined;
    if (!app) return;
    let leftAt = 0;
    let handle: { remove: () => Promise<void> } | undefined;
    void Promise.resolve(
      app.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          leftAt = Date.now();
          return;
        }
        const path = window.location.pathname;
        const refreshes =
          path === '/pro' || path.startsWith('/pro/') || path.startsWith('/dashboard');
        if (leftAt && Date.now() - leftAt > RELOAD_AFTER_MS && refreshes) window.location.reload();
      }),
    ).then((listener) => {
      handle = listener;
    });
    return () => {
      void handle?.remove();
    };
  }, []);

  return null;
}
