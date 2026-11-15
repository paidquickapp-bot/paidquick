// @polsia:user-owned — seeded by polsia/modules/better-auth; restyle freely.
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useRetryableSession } from '@/components/custom/dashboard/use-retryable-session';
import { Button } from '@/components/ui/button';
import { signOutAndRedirect } from '@/lib/business/auth-sign-out';

type AuthNavLanguage = 'en' | 'es';

interface AuthNavProps {
  className?: string;
  buttonClassName?: string;
  optimisticSignedOut?: boolean;
  /** Label language; Spanish pages (and /invoice, /login, /signup with Spanish saved) pass 'es'. */
  language?: AuthNavLanguage;
}

export const AUTH_NAV_COPY = {
  en: {
    nav: 'Account',
    logIn: 'Log in',
    signUp: 'Sign up',
    profile: 'Profile',
    signOut: 'Sign out',
    signOutFailed: 'Could not sign out. Please try again.',
    retry: 'Retry account check',
  },
  es: {
    nav: 'Cuenta',
    logIn: 'Entrar',
    signUp: 'Regístrate',
    profile: 'Perfil',
    signOut: 'Salir',
    signOutFailed: 'No se pudo cerrar la sesión. Inténtalo de nuevo.',
    retry: 'Reintentar',
  },
} as const satisfies Record<AuthNavLanguage, Record<string, string>>;

function SignedOutNav({
  className,
  buttonClassName,
  language = 'en',
}: Pick<AuthNavProps, 'className' | 'buttonClassName' | 'language'>) {
  const copy = AUTH_NAV_COPY[language];
  return (
    <nav className={className ?? 'flex items-center gap-2'} aria-label={copy.nav}>
      <Button asChild variant="ghost" className={buttonClassName}>
        <Link href="/login">{copy.logIn}</Link>
      </Button>
      <Button asChild className={buttonClassName}>
        <Link href="/signup">{copy.signUp}</Link>
      </Button>
    </nav>
  );
}

export function AuthNav({
  className,
  buttonClassName,
  optimisticSignedOut = false,
  language = 'en',
}: AuthNavProps) {
  const copy = AUTH_NAV_COPY[language];
  const { data: session, isPending, isRetryableError, retrySession } = useRetryableSession();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  if (session?.user) {
    return (
      <nav className={className ?? 'flex items-center gap-2'} aria-label={copy.nav}>
        <Button asChild variant="ghost" className={buttonClassName}>
          <Link href="/profile">{copy.profile}</Link>
        </Button>
        <Button
          type="button"
          variant="secondary"
          className={buttonClassName}
          onClick={async () => {
            try {
              await signOutAndRedirect('/');
            } catch {
              toast.error(copy.signOutFailed);
            }
          }}
        >
          {copy.signOut}
        </Button>
      </nav>
    );
  }

  if (!hydrated || isPending) {
    return optimisticSignedOut ? (
      <SignedOutNav className={className} buttonClassName={buttonClassName} language={language} />
    ) : null;
  }

  if (isRetryableError) {
    return (
      <nav className={className ?? 'flex items-center gap-2'} aria-label={copy.nav}>
        <Button type="button" variant="outline" className={buttonClassName} onClick={retrySession}>
          {copy.retry}
        </Button>
      </nav>
    );
  }

  return (
    <SignedOutNav className={className} buttonClassName={buttonClassName} language={language} />
  );
}
