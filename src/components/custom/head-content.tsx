// @polsia:user-owned — extra <head> rendered by the framework layout (null by default).
// Add <meta>/<link> here (verification, preconnect) — React hoists them. For scripts use
// next/script with the passed `nonce` (CSP-safe). Edit freely.

import { MetaPixel } from './meta-pixel';
import { NativeAppBridge } from './native-app-bridge';
import { PostHogAnalytics } from './posthog-analytics';
import { TikTokPixel } from './tiktok-pixel';

export function HeadContent({ nonce }: { nonce?: string }) {
  return (
    <>
      <meta name="google-site-verification" content="Vq0TKpTsI82YvBRPn2GxarWthJcgfDmN95IMl0ujO_E" />
      <link rel="manifest" href="/manifest.webmanifest" />
      <link rel="apple-touch-icon" href="/icon.svg" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <TikTokPixel nonce={nonce} />
      <MetaPixel nonce={nonce} />
      <NativeAppBridge />
      <PostHogAnalytics />
    </>
  );
}
