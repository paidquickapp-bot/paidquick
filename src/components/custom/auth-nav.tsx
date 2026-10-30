// @polsia:user-owned — seeded by polsia/modules/better-auth; restyle freely.
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useRetryableSession } from '@/components/custom/dashboard/use-retryable-session';
import { Button } from '@/components/ui/button';
import { signOutAndRedirect } from '@/lib/business/auth-sign-out';

interface AuthNavProps {
  className?: string;
  buttonClassName?: string;
  optimisticSignedOut?: boolean;
}

function SignedOutNav({
  className,
  buttonClassName,
}: Pick<AuthNavProps, 'className' | 'buttonClassName'>) {
  return (
    <nav className={className ?? 'flex items-center gap-2'} aria-label="Account">
      <Button asChild variant="ghost" className={buttonClassName}>
        <Link href="/login">Log in</Link>
      </Button>
      <Button asChild className={buttonClassName}>
        <Link href="/signup">Sign up</Link>
      </Button>
    </nav>
  );
}

export function AuthNav({ className, buttonClassName, optimisticSignedOut = false }: AuthNavProps) {
  const { data: session, isPending, isRetryableError, retrySession } = useRetryableSession();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (session?.user) {
    return (
      <nav className={className ?? 'flex items-center gap-2'} aria-label="Account">
        <Button asChild variant="ghost" className={buttonClassName}>
          <Link href="/profile">Profile</Link>
        </Button>
        <Button
          type="button"
          variant="secondary"
          className={buttonClassName}
          onClick={async () => {
            try {
              await signOutAndRedirect('/');
            } catch {
              toast.error('Could not sign out. Please try again.');
            }
          }}
        >
          Sign out
        </Button>
      </nav>
    );
  }

  if (!hydrated || isPending) {
    return optimisticSignedOut ? (
      <SignedOutNav className={className} buttonClassName={buttonClassName} />
    ) : null;
  }

  if (isRetryableError) {
    return (
      <nav className={className ?? 'flex items-center gap-2'} aria-label="Account">
        <Button type="button" variant="outline" className={buttonClassName} onClick={retrySession}>
          Retry account check
        </Button>
      </nav>
    );
  }

  return <SignedOutNav className={className} buttonClassName={buttonClassName} />;
}
