// @polsia:user-owned — delayed Meta Pixel bootstrap and consent-aware page views.

'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useSession } from '@/lib/auth-client';
import {
  initializeGoogleAdsWithoutConsent,
  initializeMetaPixel,
  isMetaPageViewEligiblePath,
  setMetaPixelSessionState,
  trackGoogleAdsPageViewWithoutConsent,
  trackMetaEvent,
} from '@/lib/business/meta-pixel';
import { isNativeApp } from '@/lib/business/native-app';
import {
  readTikTokConsent,
  type TikTokConsent,
  TRACKING_CONSENT_CHANGED_EVENT,
} from '@/lib/business/tiktok-pixel';

function isQaSession(session: ReturnType<typeof useSession>['data']): boolean {
  const email = session?.user.email.toLowerCase() ?? '';
  return Boolean(session?.session?.impersonatedBy) || email.endsWith('@example.invalid');
}

function pendingEventsFromUrl(): Array<'CompleteRegistration'> {
  if (typeof window === 'undefined') return [];
  const names = new URLSearchParams(window.location.search).get('meta_events');
  if (!names) return [];
  return names
    .split(',')
    .filter((name): name is 'CompleteRegistration' => name === 'CompleteRegistration');
}

export function MetaPixel({ nonce }: { nonce?: string }) {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const [consent, setConsent] = useState<TikTokConsent>('unknown');
  const [hydrated, setHydrated] = useState(false);
  const pageTracked = useRef<string | null>(null);
  const qaSession = isQaSession(session);
  const eligiblePageView = isMetaPageViewEligiblePath(pathname);
  const eligibleBootstrap = eligiblePageView || pathname === '/dashboard';

  useEffect(() => {
    if (isPending) return;
    setMetaPixelSessionState(true, qaSession, nonce);
    setConsent(readTikTokConsent());
    setHydrated(true);
  }, [isPending, nonce, qaSession]);

  useEffect(() => {
    function updateConsent(event: Event) {
      if (!(event instanceof CustomEvent)) return;
      if (event.detail === 'accepted' || event.detail === 'refused') setConsent(event.detail);
    }
    window.addEventListener(TRACKING_CONSENT_CHANGED_EVENT, updateConsent);
    return () => window.removeEventListener(TRACKING_CONSENT_CHANGED_EVENT, updateConsent);
  }, []);

  useEffect(() => {
    if (!hydrated || isPending || qaSession || !eligibleBootstrap || consent !== 'accepted') return;
    initializeMetaPixel(nonce);
  }, [consent, eligibleBootstrap, hydrated, isPending, nonce, qaSession]);

  // Google Ads Consent Mode v2: cookieless tag + page views before the visitor chooses.
  const googlePageTracked = useRef<string | null>(null);
  useEffect(() => {
    if (
      !hydrated ||
      isPending ||
      qaSession ||
      !eligibleBootstrap ||
      consent !== 'unknown' ||
      isNativeApp()
    ) {
      return;
    }
    initializeGoogleAdsWithoutConsent(nonce);
    if (eligiblePageView && googlePageTracked.current !== pathname) {
      if (trackGoogleAdsPageViewWithoutConsent()) googlePageTracked.current = pathname;
    }
  }, [
    consent,
    eligibleBootstrap,
    eligiblePageView,
    hydrated,
    isPending,
    nonce,
    pathname,
    qaSession,
  ]);

  useEffect(() => {
    if (
      !hydrated ||
      isPending ||
      qaSession ||
      !eligiblePageView ||
      consent !== 'accepted' ||
      pageTracked.current === pathname
    ) {
      return;
    }
    if (trackMetaEvent('PageView')) pageTracked.current = pathname;
  }, [consent, eligiblePageView, hydrated, isPending, pathname, qaSession]);

  useEffect(() => {
    if (!hydrated || isPending || qaSession || consent !== 'accepted') return;
    const events = pendingEventsFromUrl();
    if (events.length === 0) return;

    const eventId = new URLSearchParams(window.location.search).get('meta_event_id');
    const sent = events.every((event) =>
      trackMetaEvent(
        event,
        { content_name: 'paidquick_free_invoice' },
        eventId ? `free-invoice:${eventId}` : undefined,
      ),
    );
    if (sent) {
      const url = new URL(window.location.href);
      url.searchParams.delete('meta_events');
      url.searchParams.delete('meta_event_id');
      window.history.replaceState({}, '', url);
    }
  }, [consent, hydrated, isPending, qaSession]);

  return null;
}
