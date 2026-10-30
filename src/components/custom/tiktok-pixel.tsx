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
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-2xl border border-border bg-card p-3 text-card-foreground shadow-xl sm:inset-x-auto sm:right-6 sm:w-[min(34rem,calc(100vw-3rem))] sm:p-4"
    >
      <p className="text-xs leading-5 sm:text-sm sm:leading-6">
        Optional TikTok and Meta measurement helps PaidQuick understand advertising and product
        performance. It stays off unless you choose to allow it.{' '}
        <Link className="font-medium underline underline-offset-4" href="/privacy">
          Privacy Policy
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:flex sm:justify-end">
        <button
          type="button"
          className="min-h-10 rounded-full border border-border px-3 py-2 text-[11px] font-medium leading-4 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0 sm:whitespace-nowrap sm:px-3 sm:text-sm"
          onClick={() => chooseConsent('refused')}
        >
          Decline optional tracking
        </button>
        <button
          type="button"
          className="min-h-10 rounded-full bg-primary px-3 py-2 text-[11px] font-semibold leading-4 text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0 sm:whitespace-nowrap sm:px-3 sm:text-sm"
          onClick={() => chooseConsent('accepted')}
        >
          Allow TikTok and Meta measurement
        </button>
      </div>
    </aside>
  ) : (
    <button
      type="button"
      className="fixed bottom-4 right-4 z-40 rounded-full border border-border bg-card px-3 py-2 text-xs font-medium text-card-foreground shadow-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onClick={() => setConsent('unknown')}
    >
      Privacy choices
    </button>
  );
}
