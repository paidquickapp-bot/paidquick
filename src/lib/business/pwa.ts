// @polsia:user-owned

export const PWA_DISMISSAL_STORAGE_KEY = 'paidquick-pwa-install-dismissed-at';
export const PWA_DISMISSAL_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;
/** Set after a visitor downloads an invoice PDF; the install prompt never shows on a first visit. */
export const PWA_ELIGIBLE_STORAGE_KEY = 'paidquick-pwa-install-eligible';

/**
 * The install prompt is only offered to engaged visitors: signed-in users, or
 * visitors who have downloaded at least one invoice in this browser.
 */
export function isInstallPromptEligible(input: {
  signedIn: boolean;
  hasDownloadedInvoice: boolean;
}): boolean {
  return input.signedIn || input.hasDownloadedInvoice;
}

export function readPwaInstallEligible(): boolean {
  try {
    return window.localStorage.getItem(PWA_ELIGIBLE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Record that this browser downloaded an invoice, so a later visit may offer installation. */
export function markPwaInstallEligible(): void {
  try {
    window.localStorage.setItem(PWA_ELIGIBLE_STORAGE_KEY, 'true');
  } catch {
    // Unavailable storage just means the install prompt stays hidden.
  }
}

export function isStandaloneMode(displayModeStandalone: boolean, navigatorStandalone: boolean) {
  return displayModeStandalone || navigatorStandalone;
}

export function isPromptDismissed(
  dismissedAt: string | null,
  now = Date.now(),
  cooldownMs = PWA_DISMISSAL_COOLDOWN_MS,
) {
  if (!dismissedAt) return false;
  const timestamp = Number(dismissedAt);
  if (!Number.isFinite(timestamp) || cooldownMs <= 0) return false;
  return now < timestamp + cooldownMs;
}

/**
 * Where the install prompt never shows. The main dashboard (/dashboard) is allowed: that is where
 * signed-in users spend their time, so it is the best place to offer the home-screen icon.
 * Dashboard sub-pages stay quiet so the prompt never covers work in progress.
 */
export function shouldSuppressInstallPrompt(pathname: string | null | undefined) {
  if (!pathname) return true;
  return (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname.startsWith('/dashboard/') ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/profile'
  );
}

export function supportsIosAddToHomeScreen(userAgent: string, maxTouchPoints = 0) {
  return /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}
