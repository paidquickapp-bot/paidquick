// @polsia:user-owned — detects the PaidQuick iPhone/Android app (Capacitor shell in /mobile).
//
// The apps load the live site and add "PaidQuickApp/<version> (ios|android)" to the user agent.
// Inside the app, ad pixels stay off (no cross-app tracking, so no Apple tracking prompt).

export type NativeAppPlatform = 'ios' | 'android';

declare global {
  interface Window {
    /** Injected by the Capacitor app shell; plugins are reached through Plugins.<Name>. */
    Capacitor?: { Plugins?: Record<string, unknown> };
  }
}

export function nativeAppPlatformFromUserAgent(userAgent: string): NativeAppPlatform | null {
  if (!userAgent.includes('PaidQuickApp/')) return null;
  if (/PaidQuickApp\/[\d.]+ \(ios\)/.test(userAgent)) return 'ios';
  if (/PaidQuickApp\/[\d.]+ \(android\)/.test(userAgent)) return 'android';
  return /iPhone|iPad|iPod/.test(userAgent) ? 'ios' : 'android';
}

/** Client-side: the platform when running inside the PaidQuick app, otherwise null. */
export function nativeAppPlatform(): NativeAppPlatform | null {
  if (typeof navigator === 'undefined') return null;
  return nativeAppPlatformFromUserAgent(navigator.userAgent);
}

export function isNativeApp(): boolean {
  return nativeAppPlatform() !== null;
}
