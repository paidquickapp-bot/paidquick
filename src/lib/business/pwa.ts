// @polsia:user-owned

export const PWA_DISMISSAL_STORAGE_KEY = 'paidquick-pwa-install-dismissed-at';
export const PWA_DISMISSAL_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;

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

export function shouldSuppressInstallPrompt(pathname: string | null | undefined) {
  if (!pathname) return true;
  return (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/') ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/profile'
  );
}

export function supportsIosAddToHomeScreen(userAgent: string, maxTouchPoints = 0) {
  return /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}
