# PaidQuick phone apps (iPhone + Android)

A Capacitor shell around https://www.paidquickapp.com. The app opens `/app`, and every site
update reaches the apps right away, with no store resubmission. Only native changes (icon,
permissions, plugins, app name) need a new store build.

- App ID (both stores): `com.paidquickapp.app`
- Start page: `https://www.paidquickapp.com/app` (sends signed-in users to their dashboard)
- Offline screen: `www/offline.html`
- Inside the app the site turns off ad pixels and the cookie banner (user agent contains
  `PaidQuickApp/`).
- Pro is sold through Apple / Google Play with RevenueCat (`@revenuecat/purchases-capacitor`).
  In the app, every Pro button goes to `/app/pro` (store prices, terms, Restore purchases).
  RevenueCat: entitlement `pro`, a "current" offering with the Monthly and Annual packages.
  Server env: `REVENUECAT_IOS_PUBLIC_KEY`, `REVENUECAT_ANDROID_PUBLIC_KEY`,
  `REVENUECAT_SECRET_API_KEY`, `REVENUECAT_WEBHOOK_AUTH`; webhook URL
  `https://www.paidquickapp.com/api/revenuecat/webhook`.
- Payment apps (Venmo, Cash App…) and other sites open outside the app.

## Android test build
Every push that touches `mobile/` runs `.github/workflows/android.yml`, which builds an
installable test app. Download it from the run's **Artifacts** ("PaidQuick-Android-test").

## iPhone build (needs a Mac with Xcode and an Apple Developer account)
```
cd mobile
npm install
npx cap sync ios
npx cap open ios
```
In Xcode: pick your team under Signing & Capabilities, then Product → Archive → Distribute.

## Changing the icon or splash
Replace the PNGs in `assets/`, then run `npm run assets` and `npx cap sync`.
