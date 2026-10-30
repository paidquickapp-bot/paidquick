// @polsia:user-owned
'use client';

import { LayoutDashboard } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { EmailVerification } from '@/components/custom/email-verification';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { signOutAndRedirect } from '@/lib/business/auth-sign-out';
import { AdminNav } from './admin-nav';
import { useRetryableSession } from './use-retryable-session';

export interface AdminShellProps {
  children: ReactNode;
}

const SESSION_LOOKUP_TIMEOUT_MS = 10_000;

function hasRole(role: string | null | undefined, expected: string) {
  return (
    role
      ?.split(',')
      .map((item) => item.trim())
      .includes(expected) ?? false
  );
}

export function AdminShell({ children }: AdminShellProps) {
  const {
    data: session,
    isPending,
    isRefetching,
    isRetryableError,
    retrySession,
  } = useRetryableSession();
  const [sessionLookupTimedOut, setSessionLookupTimedOut] = useState(false);
  const router = useRouter();
  const isAdmin = hasRole(session?.user?.role, 'admin');

  useEffect(() => {
    if (!isPending && !session?.user && !isRetryableError) {
      const destination = `${window.location.pathname}${window.location.search}`;
      router.replace(`/login?callbackURL=${encodeURIComponent(destination)}`);
    }
  }, [isPending, isRetryableError, router, session?.user]);

  useEffect(() => {
    if (!isPending) {
      setSessionLookupTimedOut(false);
      return;
    }

    const timeout = window.setTimeout(
      () => setSessionLookupTimedOut(true),
      SESSION_LOOKUP_TIMEOUT_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [isPending]);

  async function handleSignOut() {
    try {
      await signOutAndRedirect('/');
    } catch {
      toast.error('Could not sign out. Please try again.');
    }
  }

  if (isPending && !sessionLookupTimedOut) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-gutter">
        <p className="text-sm text-muted-foreground">Loading dashboard...</p>
      </main>
    );
  }

  if (!session?.user) {
    if (isRetryableError || sessionLookupTimedOut) {
      return (
        <main className="flex min-h-dvh items-center justify-center bg-background px-gutter">
          <section className="flex w-full max-w-sm flex-col items-start gap-4" aria-live="polite">
            <div>
              <h1 className="text-lg font-semibold text-foreground">
                We couldn’t check your sign-in
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {sessionLookupTimedOut
                  ? 'The session check is taking longer than expected. Retry it to continue.'
                  : 'This page is still here. We’ll retry the session lookup automatically.'}
              </p>
            </div>
            <Button
              type="button"
              onClick={retrySession}
              disabled={isRefetching && !sessionLookupTimedOut}
            >
              {isRefetching && !sessionLookupTimedOut ? 'Checking again…' : 'Retry session lookup'}
            </Button>
          </section>
        </main>
      );
    }

    // The effect above redirects to /login; this is the brief transition state,
    // not a stable screen.
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-gutter">
        <p className="text-sm text-muted-foreground">Redirecting to sign in...</p>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-gutter">
        <div className="flex w-full max-w-md flex-col gap-4">
          {session.user.emailVerified ? (
            <>
              <h1 className="text-xl font-semibold">Admin access required</h1>
              <p className="text-sm text-muted-foreground">
                Your account does not have permission to access this area.
              </p>
            </>
          ) : (
            <>
              <EmailVerification email={session.user.email} callbackURL="/admin" />
              <p className="text-sm text-muted-foreground">
                Admin access requires an authorized account with a verified email.
              </p>
            </>
          )}
          <Button asChild variant="outline">
            <Link href="/dashboard">Go to your dashboard</Link>
          </Button>
          <Button type="button" variant="outline" onClick={handleSignOut}>
            Sign out
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="flex min-h-dvh flex-col">
        <header className="border-b border-border/70 bg-background">
          <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-gutter">
            <Link href="/admin" className="flex min-w-0 items-center gap-2">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-card">
                <LayoutDashboard aria-hidden="true" className="size-4" />
              </span>
              <span className="truncate text-sm font-semibold text-foreground">
                <span className="sm:hidden">Admin</span>
                <span className="hidden sm:inline">Administration</span>
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/" prefetch={false}>
                  View site
                </Link>
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleSignOut}>
                Sign out
              </Button>
            </div>
          </div>
        </header>

        <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-gutter py-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="lg:border-r lg:border-border/70 lg:pr-6">
            <AdminNav />
          </aside>

          <section className="min-w-0">
            <div className="mb-6 flex flex-col gap-1">
              <p className="text-sm text-muted-foreground">Signed in as</p>
              <p className="truncate text-sm font-medium text-foreground">
                {session.user.email ?? session.user.name ?? 'Account'}
              </p>
              <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
                Admin access
              </p>
            </div>
            <Separator className="mb-6" />
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}
