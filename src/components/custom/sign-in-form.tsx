// @polsia:user-owned
'use client';

import Link from 'next/link';
import { useState } from 'react';
import styles from '@/components/custom/auth-pages.module.css';
import { useUiCopy, useUiLanguage } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signIn } from '@/lib/auth-client';
import { isProPlanKey } from '@/lib/business/pro';

function getSafeRedirectPath(value: string | null): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return null;
  }

  try {
    const destination = new URL(value, window.location.origin);
    if (destination.origin !== window.location.origin) return null;
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return null;
  }
}

// Email + password sign-in. Composes the template's base shadcn primitives
// (Button/Input/Label) styled through the theme tokens. Restyle freely — this
// file is user-owned. Calls better-auth's authClient.signIn.email; on success
// the session cookie is set by the catch-all route handler and the page reloads.
export function SignInForm() {
  const copy = useUiCopy().auth;
  const { language } = useUiLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(undefined);
    const params = new URLSearchParams(window.location.search);
    const requestedPlan = params.get('plan');
    const plan = isProPlanKey(requestedPlan) ? requestedPlan : null;
    const requestedDestination = getSafeRedirectPath(
      params.get('callbackURL') ?? params.get('returnTo') ?? params.get('next'),
    );
    const destination = requestedDestination ?? (plan ? `/pro?plan=${plan}` : '/dashboard');
    const { error: signInError } = await signIn.email({ email, password });
    setPending(false);
    if (signInError) {
      // Auth provider messages are English; the Spanish UI shows its own generic message.
      setError(language === 'es' ? copy.signInError : (signInError.message ?? copy.signInError));
      return;
    }
    window.location.assign(destination);
  }

  return (
    <form onSubmit={handleSubmit} className={`flex flex-col gap-3 ${styles.form}`} noValidate>
      <Label htmlFor="sign-in-email">{copy.email}</Label>
      <Input
        id="sign-in-email"
        name="email"
        type="email"
        autoComplete="email"
        className={styles.input}
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        aria-invalid={error ? true : undefined}
      />
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="sign-in-password">{copy.password}</Label>
        <Link
          href="/forgot-password"
          className="text-small text-brand-600 hover:text-brand-700 hover:underline underline-offset-2 transition-colors"
        >
          {copy.forgotPassword}
        </Link>
      </div>
      <Input
        id="sign-in-password"
        name="password"
        type="password"
        autoComplete="current-password"
        className={styles.input}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        aria-invalid={error ? true : undefined}
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" disabled={pending} className={`w-full ${styles.submit}`}>
        {pending ? copy.signingIn : copy.signIn}
      </Button>
    </form>
  );
}
