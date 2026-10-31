// @polsia:user-owned — consent UI and browser-event bridge for TikTok Pixel.

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { revokeMetaPixelConsent } from '@/lib/business/meta-pixel';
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

export function TikTokPixel({ nonce }: { nonce?: string }) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<TikTokConsent>('unknown');
  const [hydrated, setHydrated] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const pageTracked = useRef<string | null>(null);

  const eligible = isTikTokEligiblePath(pathname);

  useEffect(() => {
    setConsent(readTikTokConsent());
    setHydrated(true);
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

  function chooseConsent(next: Exclude<TikTokConsent, 'unknown'>) {
    saveTikTokConsent(next);
    if (next === 'refused') revokeMetaPixelConsent();
    setConsent(next);
  }

  if (!hydrated || !eligible) return null;

  return consent === 'unknown' ? (
    <aside
      aria-label="Privacy choices"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 text-card-foreground shadow-[0_-6px_18px_rgb(0_0_0/0.06)] backdrop-blur supports-[backdrop-filter]:bg-card/85"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-1.5 text-xs sm:gap-3 sm:text-sm">
        <p
          className="min-w-0 flex-1 truncate"
          title="Optional TikTok and Meta measurement stays off unless you allow it."
        >
          Allow optional TikTok/Meta ad measurement?
        </p>
        <button
          type="button"
          className="shrink-0 rounded-sm px-1 py-1.5 font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-expanded={showOptions}
          aria-controls="privacy-choice-options"
          onClick={() => setShowOptions((current) => !current)}
        >
          Options
        </button>
        <button
          type="button"
          className="shrink-0 rounded-full bg-primary px-3.5 py-1.5 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="OK, allow optional TikTok and Meta measurement"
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
            Optional TikTok and Meta measurement stays off unless you allow it.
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
      className="fixed bottom-4 right-4 z-40 rounded-full border border-border bg-card px-3 py-2 text-xs font-medium text-card-foreground shadow-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={() => {
        setShowOptions(true);
        setConsent('unknown');
      }}
    >
      Privacy choices
    </button>
  );
}
