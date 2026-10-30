// @polsia:user-owned — send signed-in visitors with a selected plan to checkout.

'use client';

import Link from 'next/link';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useRetryableSession } from '@/components/custom/dashboard/use-retryable-session';
import { Button } from '@/components/ui/button';
import type { ProPlanKey } from '@/lib/business/pro';
import { startProCheckout } from '@/lib/business/pro-checkout';

interface SignupPlanGateProps {
  plan: ProPlanKey | null;
  holidayDeal?: boolean;
  children: ReactNode;
}

export function SignupPlanGate({ plan, holidayDeal = false, children }: SignupPlanGateProps) {
  const { data: session, isPending, isRetryableError, retrySession } = useRetryableSession();
  const [attempt, setAttempt] = useState(0);
  const [checkoutError, setCheckoutError] = useState(false);
  const attempted = useRef<string | null>(null);

  useEffect(() => {
    if (!plan || !session?.user || isPending) return;

    const attemptKey = `${session.user.id}:${plan}:${attempt}`;
    if (attempted.current === attemptKey) return;
    attempted.current = attemptKey;

    void startProCheckout(plan, holidayDeal)
      .then((result) => {
        window.location.assign(result.kind === 'active' ? '/dashboard' : result.url);
      })
      .catch(() => setCheckoutError(true));
  }, [attempt, holidayDeal, isPending, plan, session?.user]);

  if (!plan) return children;

  if (isPending && !session?.user) {
    return (
      <output className="px-6 py-12 text-center text-sm text-muted-foreground">
        Checking your account…
      </output>
    );
  }

  if (isRetryableError && !session?.user) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center" aria-live="polite">
        <p className="text-sm text-muted-foreground">We couldn’t check your account yet.</p>
        <Button type="button" variant="outline" onClick={retrySession}>
          Retry account check
        </Button>
      </div>
    );
  }

  if (!session?.user) return children;

  if (checkoutError) {
    return (
      <div
        className="flex flex-col items-center gap-3 px-6 py-10 text-center"
        aria-live="assertive"
      >
        <p className="text-sm text-muted-foreground">
          We couldn’t start checkout. No Pro access was granted.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            onClick={() => {
              setCheckoutError(false);
              setAttempt((value) => value + 1);
            }}
          >
            Try checkout again
          </Button>
          <Button asChild variant="outline">
            <Link href={`/pro?plan=${plan}`}>Review this plan</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <output className="px-6 py-12 text-center text-sm text-muted-foreground">
      Taking you to secure {plan} checkout…
    </output>
  );
}
