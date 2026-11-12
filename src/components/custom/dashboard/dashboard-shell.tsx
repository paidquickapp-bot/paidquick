// @polsia:user-owned
'use client';

import { LogOut, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { EmailVerification } from '@/components/custom/email-verification';
import { PaidQuickAppHeader } from '@/components/custom/paidquick-app-header';
import { UiLanguageSwitch, useDashboardCopy } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { apiFetch } from '@/lib/api-client';
import { accountStateLabel } from '@/lib/business/account-state-label';
import { signOutAndRedirect } from '@/lib/business/auth-sign-out';
import {
  type TrialDashboardResponse,
  trialDashboardResponseSchema,
} from '@/lib/contracts/pro-trial';
import { DashboardNav } from './dashboard-nav';
import { useRetryableSession } from './use-retryable-session';

export interface DashboardShellProps {
  children: ReactNode;
}

function hasRole(role: string | null | undefined, expected: string) {
  return (
    role
      ?.split(',')
      .map((item) => item.trim())
      .includes(expected) ?? false
  );
}

export function DashboardShell({ children }: DashboardShellProps) {
  const {
    data: session,
    error: sessionError,
    isPending,
    isRefetching,
    isRetryableError,
    retrySession,
  } = useRetryableSession();
  const router = useRouter();
  const dashboardCopy = useDashboardCopy();
  const copy = dashboardCopy.shell;
  const isAdmin = hasRole(session?.user?.role, 'admin');
  const [accountState, setAccountState] = useState<TrialDashboardResponse | null>(null);
  const [accountStateUnavailable, setAccountStateUnavailable] = useState(false);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    let active = true;
    setAccountState(null);
    setAccountStateUnavailable(false);
    void apiFetch('/api/pro/trial/dashboard', { schema: trialDashboardResponseSchema })
      .then((state) => {
        if (active) setAccountState(state);
      })
      .catch(() => {
        if (active) setAccountStateUnavailable(true);
      });
    return () => {
      active = false;
    };
  }, [session?.user?.id]);

  useEffect(() => {
    if (!isPending && !session?.user && !isRetryableError) {
      const destination = `${window.location.pathname}${window.location.search}`;
      router.replace(`/login?callbackURL=${encodeURIComponent(destination)}`);
    }
  }, [isPending, isRetryableError, router, session?.user]);

  async function handleSignOut() {
    try {
      await signOutAndRedirect('/');
    } catch {
      toast.error(copy.signOutFailed);
    }
  }

  if (isPending) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-gutter">
        <p className="text-sm text-muted-foreground">{copy.loading}</p>
      </main>
    );
  }

  if (!session?.user) {
    if (isRetryableError) {
      return (
        <main className="flex min-h-dvh items-center justify-center bg-background px-gutter">
          <section className="flex w-full max-w-sm flex-col items-start gap-4" aria-live="polite">
            <div>
              <h1 className="text-lg font-semibold text-foreground">{copy.sessionErrorTitle}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{copy.sessionErrorBody}</p>
            </div>
            <Button type="button" onClick={retrySession} disabled={isPending || isRefetching}>
              {isPending || isRefetching ? copy.checkingAgain : copy.retrySession}
            </Button>
            {sessionError ? <span className="sr-only">{copy.sessionErrorSr}</span> : null}
          </section>
        </main>
      );
    }

    // The effect above redirects to /login; this is the brief transition state,
    // not a stable screen.
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-gutter">
        <p className="text-sm text-muted-foreground">{copy.redirecting}</p>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="flex min-h-dvh flex-col">
        <PaidQuickAppHeader>
          {isAdmin && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-10 w-10 rounded-full p-0 sm:h-9 sm:w-auto sm:px-3"
            >
              <Link href="/admin" aria-label={copy.openAdministration} title={copy.administration}>
                <ShieldCheck aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">{copy.administration}</span>
              </Link>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-10 w-10 rounded-full p-0 sm:h-9 sm:w-auto sm:px-3"
            onClick={handleSignOut}
            aria-label={copy.signOut}
            title={copy.signOut}
          >
            <LogOut aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">{copy.signOut}</span>
          </Button>
        </PaidQuickAppHeader>

        <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-gutter py-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="min-w-0 lg:border-r lg:border-border/70 lg:pr-6">
            <DashboardNav />
          </aside>

          <section className="min-w-0">
            <div className="mb-6 flex min-w-0 flex-col gap-1 rounded-2xl border border-border/80 bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">
                  {copy.yourWorkspace}
                </p>
                <p className="truncate text-sm font-medium text-foreground">
                  {session.user.email ?? session.user.name ?? copy.account}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 sm:justify-end">
                <p className="text-xs font-medium text-muted-foreground">
                  {isAdmin
                    ? copy.adminAccess
                    : accountState
                      ? accountStateLabel(accountState, copy)
                      : accountStateUnavailable
                        ? copy.statusUnavailable
                        : copy.checkingAccount}
                </p>
                <UiLanguageSwitch variant="compact" />
              </div>
            </div>
            {!session.user.emailVerified && session.user.email ? (
              <aside className="mb-6 grid gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <p className="text-sm font-medium text-foreground">
                  {dashboardCopy.common.verifyEmailBeforeSending}
                </p>
                <EmailVerification
                  email={session.user.email}
                  callbackURL="/dashboard"
                  showHeading={false}
                  showDescription={false}
                />
              </aside>
            ) : null}
            <Separator className="mb-6" />
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}
