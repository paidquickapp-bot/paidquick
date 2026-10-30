// @polsia:user-owned — the agent OWNS this file (edit freely).
// Writable home for root/global UI (Cmd+K palette, global keyboard listeners,
// app-wide overlays/dialogs), mounted once at the app root by layout.tsx.
// Put root mounts here, NOT in framework-owned layout.tsx. Returns null by default.

'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import { captureCampaignAttribution } from '@/lib/business/campaign-attribution';
import { trackPageView, trackVisitorSessionStarted } from '@/lib/business/product-events-client';
import { PwaInstallPrompt } from './pwa-install-prompt';

function QaSessionBanner() {
  const { data, refetch } = useSession();
  const router = useRouter();
  const bannerRef = useRef<HTMLOutputElement>(null);
  const isImpersonating = Boolean(data?.session?.impersonatedBy);

  useEffect(() => {
    if (!isImpersonating || !bannerRef.current) return;
    const originalPaddingTop = document.body.style.paddingTop;
    const updateBodyOffset = () => {
      if (bannerRef.current) document.body.style.paddingTop = `${bannerRef.current.offsetHeight}px`;
    };
    const observer = new ResizeObserver(updateBodyOffset);
    observer.observe(bannerRef.current);
    updateBodyOffset();
    return () => {
      observer.disconnect();
      document.body.style.paddingTop = originalPaddingTop;
    };
  }, [isImpersonating]);

  async function returnToAdmin() {
    try {
      await apiFetch('/api/qa-session/return', { method: 'POST' });
      await refetch();
      router.replace('/admin');
      router.refresh();
    } catch {
      toast.error('Could not return to admin. Please try again.');
    }
  }

  if (!isImpersonating) return null;

  return (
    <output
      ref={bannerRef}
      className="fixed inset-x-0 top-0 z-[100] border-b border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
    >
      <div className="mx-auto flex min-h-12 max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-sm sm:justify-between">
        <p className="font-semibold">QA session — return to admin</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="border-current bg-transparent text-current hover:bg-amber-200 dark:hover:bg-amber-900"
          onClick={returnToAdmin}
        >
          Return to admin
        </Button>
      </div>
    </output>
  );
}

export function GlobalMounts() {
  const pathname = usePathname();

  useEffect(() => {
    captureCampaignAttribution(window.location.search);
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return;
    if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) return;
    trackVisitorSessionStarted();
    trackPageView();
  }, [pathname]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    void navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        Promise.all(registrations.map((registration) => registration.unregister())),
      )
      .catch(() => undefined);
    void caches
      .keys()
      .then((cacheNames) => Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName))))
      .catch(() => undefined);
  }, []);

  return (
    <>
      <QaSessionBanner />
      <PwaInstallPrompt pathname={pathname} />
    </>
  );
}
