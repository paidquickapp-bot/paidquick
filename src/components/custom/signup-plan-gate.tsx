// @polsia:user-owned — send signed-in visitors with a selected plan to checkout.

'use client';

import Link from 'next/link';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useRetryableSession } from '@/components/custom/dashboard/use-retryable-session';
import { useUiCopy } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import type { ProPlanKey } from '@/lib/business/pro';
import { startProCheckout } from '@/lib/business/pro-checkout';

interface SignupPlanGateProps {
  plan: ProPlanKey | null;
  children: ReactNode;
}

export function SignupPlanGate({ plan, children }: SignupPlanGateProps) {
  const copy = useUiCopy().auth;
  const { data: session, isPending, isRetryableError, retrySession } = useRetryableSession();
  const [attempt, setAttempt] = useState(0);
  const [checkoutError, setCheckoutError] = useState(false);
  const attempted = useRef<string | null>(null);

  useEffect(() => {
    if (!plan || !session?.user || isPending) return;

    const attemptKey = `${session.user.id}:${plan}:${attempt}`;
    if (attempted.current === attemptKey) return;
    attempted.current = attemptKey;

    void startProCheckout(plan)
      .then((result) => {
        window.location.assign(result.kind === 'active' ? '/dashboard' : result.url);
      })
      .catch(() => setCheckoutError(true));
  }, [attempt, isPending, plan, session?.user]);

  if (!plan) return children;

  if (isPending && !session?.user) {
    return (
      <output className="px-6 py-12 text-center text-sm text-muted-foreground">
        {copy.checkingAccount}
      </output>
    );
  }

  if (isRetryableError && !session?.user) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center" aria-live="polite">
        <p className="text-sm text-muted-foreground">{copy.accountCheckFailed}</p>
        <Button type="button" variant="outline" onClick={retrySession}>
          {copy.retryAccountCheck}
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
        <p className="text-sm text-muted-foreground">{copy.checkoutFailed}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            onClick={() => {
              setCheckoutError(false);
              setAttempt((value) => value + 1);
            }}
          >
            {copy.retryCheckout}
          </Button>
          <Button asChild variant="outline">
            <Link href={`/pro?plan=${plan}`}>{copy.reviewPlan}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <output className="px-6 py-12 text-center text-sm text-muted-foreground">
      {copy.redirectingCheckout(plan)}
    </output>
  );
}
