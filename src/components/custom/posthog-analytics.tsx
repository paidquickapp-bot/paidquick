// @polsia:user-owned — PostHog product analytics in the browser (page views + identity).
//
// Consent follows the same banner as the ad pixels (paidquick:tiktok-consent):
//   - unknown  → cookieless: in-memory ids only, nothing stored on the device
//   - accepted → normal persistence so returning visitors are recognised
//   - refused  → never loads; opts out if it was already running
// QA, owner/admin and impersonated sessions are never tracked. Signups themselves are captured server-side
// (see @/lib/business/posthog) so they count even when this script is blocked.

'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import posthog from 'posthog-js';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useSession } from '@/lib/auth-client';
import {
  isPostHogExcludedEmail,
  POSTHOG_API_HOST,
  POSTHOG_PROJECT_KEY,
} from '@/lib/business/posthog';
import {
  readTikTokConsent,
  type TikTokConsent,
  TRACKING_CONSENT_CHANGED_EVENT,
} from '@/lib/business/tiktok-pixel';

let initialized = false;

// Devices that have opened the admin area (the owner's own browsers) are marked once and never
// tracked again, even on public pages, so our own browsing never counts as visitor traffic.
const INTERNAL_DEVICE_KEY = 'paidquick:internal-device';
function readInternalDevice(): boolean {
  try {
    return window.localStorage.getItem(INTERNAL_DEVICE_KEY) === '1';
  } catch {
    return false;
  }
}
function markInternalDevice(): void {
  try {
    window.localStorage.setItem(INTERNAL_DEVICE_KEY, '1');
  } catch {
    // Storage blocked: the role check below still excludes signed-in admins.
  }
}

function initPostHog(consent: TikTokConsent): void {
  if (initialized) return;
  initialized = true;
  posthog.init(POSTHOG_PROJECT_KEY, {
    api_host: POSTHOG_API_HOST,
    defaults: '2025-05-24',
    persistence: consent === 'accepted' ? 'localStorage+cookie' : 'memory',
    capture_pageview: false, // sent manually below so App Router navigations count
    capture_pageleave: true,
    autocapture: true,
    disable_session_recording: true,
    disable_surveys: true,
    person_profiles: 'identified_only',
  });
}

function PostHogTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session, isPending } = useSession();
  const [consent, setConsent] = useState<TikTokConsent | null>(null);
  // State (not just the module flag) so the page-view effect re-runs once PostHog has started.
  const [ready, setReady] = useState(initialized);
  const [internalDevice, setInternalDevice] = useState(false);
  const lastUrl = useRef<string | null>(null);
  const identifiedId = useRef<string | null>(null);

  // Admins (the owner) and impersonated sessions are never tracked, so our own browsing
  // doesn't inflate visitor and funnel numbers.
  const excluded =
    internalDevice ||
    Boolean(session?.session?.impersonatedBy) ||
    session?.user?.role === 'admin' ||
    isPostHogExcludedEmail(session?.user.email);

  useEffect(() => {
    if (pathname?.startsWith('/admin') || session?.user?.role === 'admin') markInternalDevice();
    if (readInternalDevice()) setInternalDevice(true);
  }, [pathname, session?.user?.role]);

  useEffect(() => {
    setConsent(readTikTokConsent());
    function onConsent(event: Event) {
      if (!(event instanceof CustomEvent)) return;
      if (event.detail === 'accepted' || event.detail === 'refused') setConsent(event.detail);
    }
    window.addEventListener(TRACKING_CONSENT_CHANGED_EVENT, onConsent);
    return () => window.removeEventListener(TRACKING_CONSENT_CHANGED_EVENT, onConsent);
  }, []);

  // Start, upgrade persistence, or stop as consent changes.
  useEffect(() => {
    if (consent === null || isPending) return;
    if (consent === 'refused' || excluded) {
      if (initialized) posthog.opt_out_capturing();
      return;
    }
    if (!initialized) {
      initPostHog(consent);
      setReady(true);
    } else if (consent === 'accepted') {
      posthog.set_config({ persistence: 'localStorage+cookie' });
      if (posthog.has_opted_out_capturing()) posthog.opt_in_capturing();
    }
  }, [consent, excluded, isPending]);

  // Page views for every client-side navigation.
  useEffect(() => {
    if (!ready || consent === null || consent === 'refused' || excluded) return;
    const query = searchParams?.toString();
    const url = `${window.location.origin}${pathname}${query ? `?${query}` : ''}`;
    if (lastUrl.current === url) return;
    lastUrl.current = url;
    posthog.capture('$pageview', { $current_url: url });
  }, [ready, consent, excluded, pathname, searchParams]);

  // Tie the anonymous visitor to the account (same id the server-side signup event uses).
  useEffect(() => {
    if (!ready || consent === null || consent === 'refused' || excluded) return;
    const userId = session?.user.id;
    if (userId && identifiedId.current !== userId) {
      identifiedId.current = userId;
      posthog.identify(userId);
    } else if (!userId && !isPending && identifiedId.current) {
      identifiedId.current = null;
      posthog.reset();
    }
  }, [ready, consent, excluded, isPending, session?.user.id]);

  return null;
}

export function PostHogAnalytics() {
  // useSearchParams needs a Suspense boundary to keep pages statically renderable.
  return (
    <Suspense fallback={null}>
      <PostHogTracker />
    </Suspense>
  );
}
