// @polsia:user-owned

'use client';

import { Download, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSession } from '@/lib/auth-client';
import { isNativeApp } from '@/lib/business/native-app';
import {
  isInstallPromptEligible,
  isPromptDismissed,
  isStandaloneMode,
  PWA_DISMISSAL_COOLDOWN_MS,
  PWA_DISMISSAL_STORAGE_KEY,
  type PwaInstallLanguage,
  pwaInstallCopy,
  pwaInstallLanguage,
  readPwaInstallEligible,
  shouldSuppressInstallPrompt,
  supportsIosAddToHomeScreen,
} from '@/lib/business/pwa';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PwaInstallPromptProps {
  pathname: string | null;
}

function readDismissedAt() {
  try {
    return window.localStorage.getItem(PWA_DISMISSAL_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveDismissedAt() {
  try {
    window.localStorage.setItem(PWA_DISMISSAL_STORAGE_KEY, String(Date.now()));
  } catch {
    // Private browsing and unavailable storage should not block installation.
  }
}

export function PwaInstallPrompt({ pathname }: PwaInstallPromptProps) {
  const { data: session } = useSession();
  const deferredPrompt = useRef<BeforeInstallPromptEvent | null>(null);
  // Read on mount and on navigation only, so a download never stacks this prompt
  // on top of the post-download signup prompt on the same page.
  const [hasDownloadedInvoice, setHasDownloadedInvoice] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [isDismissed, setIsDismissed] = useState(true);
  const [iosGuide, setIosGuide] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  // This prompt mounts outside the pages' language providers, so follow <html lang>, which the
  // Spanish pages (and /invoice?lang=es) set, and keep following it if the visitor switches.
  const [language, setLanguage] = useState<PwaInstallLanguage>('en');

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setLanguage(pwaInstallLanguage(root.getAttribute('lang')));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['lang'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (pathname !== null) setHasDownloadedInvoice(readPwaInstallEligible());
  }, [pathname]);

  useEffect(() => {
    const standalone = isStandaloneMode(
      window.matchMedia('(display-mode: standalone)').matches,
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone),
    );
    const dismissed = isPromptDismissed(readDismissedAt());
    const ios = supportsIosAddToHomeScreen(
      window.navigator.userAgent,
      window.navigator.maxTouchPoints,
    );

    setIsStandalone(standalone);
    setIsDismissed(dismissed);
    setIosGuide(!standalone && !dismissed && ios);

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferredPrompt.current = event as BeforeInstallPromptEvent;
      setCanInstall(true);
      setIosGuide(false);
    };
    const handleAppInstalled = () => {
      deferredPrompt.current = null;
      setCanInstall(false);
      setIosGuide(false);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const dismiss = () => {
    saveDismissedAt();
    setIsDismissed(true);
    setCanInstall(false);
    setIosGuide(false);
  };

  const install = async () => {
    const promptEvent = deferredPrompt.current;
    if (!promptEvent) return;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    deferredPrompt.current = null;
    setCanInstall(false);
    if (choice.outcome === 'dismissed') {
      dismiss();
    } else {
      setIsStandalone(true);
    }
  };

  if (
    isNativeApp() ||
    !isInstallPromptEligible({ signedIn: Boolean(session?.user), hasDownloadedInvoice }) ||
    isStandalone ||
    isDismissed ||
    shouldSuppressInstallPrompt(pathname) ||
    (!canInstall && !iosGuide)
  ) {
    return null;
  }

  const copy = pwaInstallCopy(language);

  return (
    <aside
      className="fixed inset-x-4 bottom-4 z-50 rounded-2xl border border-primary/20 bg-card p-4 text-card-foreground shadow-2xl sm:left-auto sm:right-6 sm:max-w-sm"
      style={{ paddingBottom: `max(1rem, env(safe-area-inset-bottom))` }}
      aria-labelledby="pwa-install-title"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          {iosGuide ? (
            <Share2 aria-hidden="true" className="size-5" />
          ) : (
            <Download aria-hidden="true" className="size-5" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="pwa-install-title" className="text-sm font-semibold">
            {copy.title}
          </h2>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">
            {iosGuide ? copy.iosBody : copy.body}
          </p>
        </div>
      </div>
      {iosGuide ? (
        <div className="mt-3 rounded-xl bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{copy.iosSafariLabel}</span>{' '}
          {copy.iosSafariSteps}{' '}
          <span className="font-medium text-foreground">{copy.addToHomeScreen}</span>.
        </div>
      ) : null}
      <div className="mt-4 flex gap-2">
        {canInstall ? (
          <button
            type="button"
            className="min-h-11 flex-1 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
            onClick={() => void install()}
          >
            {copy.install}
          </button>
        ) : null}
        <button
          type="button"
          className="min-h-11 flex-1 rounded-lg border border-border px-4 py-2 text-sm font-semibold outline-offset-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          onClick={dismiss}
        >
          {copy.notNow}
        </button>
      </div>
      <p className="sr-only">
        {copy.notNowHint(Math.round(PWA_DISMISSAL_COOLDOWN_MS / 86400000))}
      </p>
    </aside>
  );
}
