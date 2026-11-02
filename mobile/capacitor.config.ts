// PaidQuick iPhone + Android apps.
//
// The apps are a native shell around the live site: every website update reaches the apps with
// no store resubmission. Pages tell they are inside the app from the user agent
// ("PaidQuickApp/<platform>"), which turns off ad pixels and the cookie banner.
//
// Links to other sites (Stripe checkout for Pro, Venmo, Cash App, PayPal…) are not in
// allowNavigation, so Capacitor opens them in the phone's browser or the payment app itself.
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.paidquickapp.app',
  appName: 'PaidQuick',
  // Only used when the phone is offline (the "no connection" screen).
  webDir: 'www',
  server: {
    url: 'https://www.paidquickapp.com/app',
    allowNavigation: ['www.paidquickapp.com', 'paidquickapp.com'],
    errorPath: 'offline.html',
  },
  appendUserAgent: 'PaidQuickApp/1.0',
  ios: {
    appendUserAgent: 'PaidQuickApp/1.0 (ios)',
    contentInset: 'automatic',
    limitsNavigationsToAppBoundDomains: false,
  },
  android: {
    appendUserAgent: 'PaidQuickApp/1.0 (android)',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#ffffff',
      showSpinner: false,
    },
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#ffffff',
      overlaysWebView: false,
    },
  },
};

export default config;
