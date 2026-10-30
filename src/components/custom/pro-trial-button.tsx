// @polsia:user-owned — session-aware entry point for a PaidQuick Pro trial.

'use client';

import type { ReactNode } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRetryableSession } from '@/components/custom/dashboard/use-retryable-session';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';
import type { ProPlanKey } from '@/lib/business/pro';
import { startProTrialOrCheckout } from '@/lib/business/pro-checkout';

interface ProTrialButtonProps {
  plan: ProPlanKey;
  children: ReactNode;
  className?: string;
  size?: 'default' | 'sm' | 'lg';
  variant?: 'default' | 'outline' | 'ghost' | 'link' | 'secondary';
}

export function ProTrialButton({
  plan,
  children,
  className,
  size = 'lg',
  variant = 'default',
}: ProTrialButtonProps) {
  const { data: session, isPending, isRetryableError, retrySession } = useRetryableSession();
  const [pending, setPending] = useState(false);
  const [pendingLabel, setPendingLabel] = useState<string | null>(null);

  async function handleClick() {
    if (isRetryableError && !session?.user) {
      retrySession();
      return;
    }

    let currentSession = session;
    if (isPending) {
      setPending(true);
      setPendingLabel('Checking account…');
      try {
        currentSession = (await authClient.getSession()).data;
      } catch {
        currentSession = null;
      }
    }

    if (!currentSession?.user) {
      setPending(false);
      setPendingLabel(null);
      window.location.assign(`/signup?plan=${plan}`);
      return;
    }

    setPending(true);
    setPendingLabel('Starting your Pro access…');
    try {
      const result = await startProTrialOrCheckout(plan);
      if (result.kind === 'flagged') {
        window.location.assign('/pro?trial=repeat');
        return;
      }
      window.location.assign(result.kind === 'active' ? '/dashboard' : result.url);
    } catch {
      toast.error('Checkout is not available right now. Please try again shortly.');
      setPending(false);
      setPendingLabel(null);
    }
  }

  const label = pending
    ? (pendingLabel ?? children)
    : isRetryableError && !session?.user
      ? 'Retry account check'
      : children;

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      className={className}
      onClick={() => void handleClick()}
      disabled={pending}
      data-paidquick-funnel="free-trial-cta"
    >
      {label}
    </Button>
  );
}
