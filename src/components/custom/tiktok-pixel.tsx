// @polsia:user-owned — consent UI and browser-event bridge for TikTok Pixel.

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { revokeMetaPixelConsent } from '@/lib/business/meta-pixel';
import { isNativeApp } from '@/lib/business/native-app';
import {
  initializeTikTokPixel,
  isTikTokEligiblePath,
  readTikTokConsent,
  saveTikTokConsent,
  type TikTokBrowserEventName,
  type TikTokConsent,
  trackTikTokEvent,
} from '@/lib/business/tiktok-pixel';

const pendingEventNames = new Set<TikTokBrowserEventName>([
  'EmailVerification',
  'InvoiceEmailSent',
]);

function pendingEventsFromUrl(): TikTokBrowserEventName[] {
  if (typeof window === 'undefined') return [];
  const names = new URLSearchParams(window.location.search).get('tiktok_events');
  if (!names) return [];
  return names
    .split(',')
    .filter((name): name is TikTokBrowserEventName =>
      pendingEventNames.has(name as TikTokBrowserEventName),
    );
}

/** Fired by footer "Privacy choices" links; reopens the consent options. */
export const OPEN_PRIVACY_CHOICES_EVENT = 'pq:open-privacy-choices';

/**
 * In-page "Privacy choices" link (footers). On phones this replaces the floating button,
 * which covered the invoice form.
 */
export function PrivacyChoicesLink({
  className,
  label = 'Privacy choices',
}: {
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(OPEN_PRIVACY_CHOICES_EVENT))}
    >
      {label}
    </button>
  );
}

export function TikTokPixel({ nonce }: { nonce?: string }) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<TikTokConsent>('unknown');
  const [hydrated, setHydrated] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const pageTracked = useRef<string | null>(null);
  const bannerRef = useRef<HTMLElement>(null);

  const eligible = isTikTokEligiblePath(pathname);

  useEffect(() => {
    setConsent(readTikTokConsent());
    setHydrated(true);
  }, []);

  useEffect(() => {
    function reopen() {
      setShowOptions(true);
      setConsent('unknown');
    }
    window.addEventListener(OPEN_PRIVACY_CHOICES_EVENT, reopen);
    return () => window.removeEventListener(OPEN_PRIVACY_CHOICES_EVENT, reopen);
  }, []);

  useEffect(() => {
    if (!hydrated || !eligible || consent !== 'accepted') return;
    initializeTikTokPixel(nonce);
  }, [consent, eligible, hydrated, nonce]);

  useEffect(() => {
    if (!hydrated || !eligible || consent !== 'accepted' || pageTracked.current === pathname) {
      return;
    }
    if (trackTikTokEvent('PageView', { page_path: pathname }, undefined)) {
      pageTracked.current = pathname;
    }
  }, [consent, eligible, hydrated, pathname]);

  useEffect(() => {
    if (!hydrated || !eligible || consent !== 'accepted') return;
    const events = pendingEventsFromUrl();
    if (events.length === 0) return;

    const eventId = new URLSearchParams(window.location.search).get('tiktok_event_id');
    const sent = events.every((event) =>
      trackTikTokEvent(
        event,
        { content_name: event === 'EmailVerification' ? 'free_invoice' : 'invoice_email' },
        eventId ? `${event}:${eventId}` : undefined,
      ),
    );
    if (sent) {
      const url = new URL(window.location.href);
      url.searchParams.delete('tiktok_events');
      url.searchParams.delete('tiktok_event_id');
      window.history.replaceState({}, '', url);
    }
  }, [consent, eligible, hydrated]);

  useEffect(() => {
    if (!hydrated || !eligible) return;

    function handleClick(event: MouseEvent) {
      if (readTikTokConsent() !== 'accepted') return;
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest('[data-paidquick-funnel="free-trial-cta"]');
      if (!target) return;
      trackTikTokEvent('ClickButton', {
        content_name: 'free_trial_cta',
        content_type: 'trial',
      });
    }

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [eligible, hydrated]);

  // Tell fixed page elements (the invoice form's sticky Download bar) how tall the banner is,
  // so they sit above it instead of underneath.
  const bannerShown = hydrated && eligible && consent === 'unknown';
  useEffect(() => {
    const root = document.documentElement;
    const clear = () => {
      root.style.removeProperty('--pq-consent-offset');
      root.style.removeProperty('--pq-bar-safe-area');
    };
    const banner = bannerRef.current;
    if (!bannerShown || !banner) {
      clear();
      return;
    }
    const update = () => {
      root.style.setProperty('--pq-consent-offset', `${banner.offsetHeight}px`);
      root.style.setProperty('--pq-bar-safe-area', '0px');
    };
    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(banner);
    return () => {
      observer?.disconnect();
      clear();
    };
  }, [bannerShown]);

  function chooseConsent(next: Exclude<TikTokConsent, 'unknown'>) {
    saveTikTokConsent(next);
    if (next === 'refused') revokeMetaPixelConsent();
    setConsent(next);
  }

  // No privacy banner in the phone apps: ad pixels never load there.
  if (!hydrated || !eligible || isNativeApp()) return null;

  return consent === 'unknown' ? (
    <aside
      ref={bannerRef}
      aria-label="Privacy choices"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 text-card-foreground shadow-[0_-6px_18px_rgb(0_0_0/0.06)] backdrop-blur supports-[backdrop-filter]:bg-card/85"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-3 py-1 text-[0.8125rem] sm:gap-3 sm:px-4 sm:py-1.5 sm:text-sm">
        <p
          className="min-w-0 flex-1 truncate"
          title="Optional TikTok and Meta measurement stays off unless you allow it. Google Ads only gets basic cookieless signals until you choose."
        >
          <span className="sm:hidden">Allow optional ad measurement?</span>
          <span className="hidden sm:inline">
            Allow optional TikTok/Meta/Google ad measurement?
          </span>
        </p>
        <button
          type="button"
          className="shrink-0 rounded-sm px-1 py-1 font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-expanded={showOptions}
          aria-controls="privacy-choice-options"
          onClick={() => setShowOptions((current) => !current)}
        >
          Options
        </button>
        <button
          type="button"
          className="shrink-0 rounded-full bg-primary px-3 py-1 font-semibold sm:px-3.5 sm:py-1.5 text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="OK, allow optional TikTok, Meta and Google Ads measurement"
          onClick={() => chooseConsent('accepted')}
        >
          OK
        </button>
      </div>
      {showOptions ? (
        <div
          id="privacy-choice-options"
          className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-1 px-4 pb-2 text-xs"
        >
          <span className="text-muted-foreground">
            Optional TikTok and Meta measurement stays off unless you allow it. Until you choose,
            Google Ads only receives basic cookieless signals; declining turns it off.
          </span>
          <button
            type="button"
            className="rounded-full border border-border px-3 py-1 font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => chooseConsent('refused')}
          >
            Decline optional tracking
          </button>
          <Link className="font-medium underline underline-offset-4" href="/privacy">
            Privacy Policy
          </Link>
        </div>
      ) : null}
    </aside>
  ) : (
    <button
      type="button"
      style={{ bottom: 'calc(1rem + var(--pq-sticky-offset, 0px))' }}
      className="fixed right-4 z-40 hidden rounded-full border border-border bg-card px-3 py-2 text-xs font-medium sm:block text-card-foreground shadow-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={() => {
        setShowOptions(true);
        setConsent('unknown');
      }}
    >
      Privacy choices
    </button>
  );
}
