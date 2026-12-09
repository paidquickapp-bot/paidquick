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

export type PwaInstallLanguage = 'en' | 'es';

export interface PwaInstallCopy {
  title: string;
  body: string;
  iosBody: string;
  iosSafariLabel: string;
  iosSafariSteps: string;
  addToHomeScreen: string;
  install: string;
  notNow: string;
  notNowHint: (days: number) => string;
}

const PWA_INSTALL_COPY: Record<PwaInstallLanguage, PwaInstallCopy> = {
  en: {
    title: 'Add PaidQuick to your home screen',
    body: 'Create invoices and check payments faster.',
    iosBody: 'Tap Share, then choose Add to Home Screen to create invoices and check payments faster.',
    iosSafariLabel: 'Safari:',
    iosSafariSteps: 'use the Share button, then select',
    addToHomeScreen: 'Add to Home Screen',
    install: 'Install',
    notNow: 'Not now',
    notNowHint: (days) => `Not now hides this prompt for ${days} days.`,
  },
  es: {
    title: 'Agrega PaidQuick a tu pantalla de inicio',
    body: 'Crea facturas y revisa tus pagos más rápido.',
    iosBody:
      'Toca Compartir y elige Agregar a inicio para crear facturas y revisar tus pagos más rápido.',
    iosSafariLabel: 'Safari:',
    iosSafariSteps: 'usa el botón Compartir y luego elige',
    addToHomeScreen: 'Agregar a inicio',
    install: 'Instalar',
    notNow: 'Ahora no',
    notNowHint: (days) => `"Ahora no" oculta este aviso por ${days} días.`,
  },
};

/** The page's language as the <html lang> attribute states it (es, es-US -> Spanish; anything else English). */
export function pwaInstallLanguage(htmlLang: string | null | undefined): PwaInstallLanguage {
  return (htmlLang ?? '').toLowerCase().startsWith('es') ? 'es' : 'en';
}

export function pwaInstallCopy(language: PwaInstallLanguage): PwaInstallCopy {
  return PWA_INSTALL_COPY[language];
}
