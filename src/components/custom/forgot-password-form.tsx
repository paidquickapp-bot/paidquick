// @polsia:user-owned
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/lib/auth-client';
import { PASSWORD_RESET_CALLBACK_PATH, PASSWORD_RESET_PUBLIC_MESSAGE } from '@/lib/password-reset';

function isOfflineError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    (error as { status?: unknown }).status === 0
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | undefined>();
  const [offline, setOffline] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(undefined);
    setOffline(false);

    try {
      const result = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: PASSWORD_RESET_CALLBACK_PATH,
      });
      if (result.error && isOfflineError(result.error)) {
        setOffline(true);
      } else {
        setMessage(PASSWORD_RESET_PUBLIC_MESSAGE);
      }
    } catch (error) {
      if (isOfflineError(error)) {
        setOffline(true);
      } else {
        setMessage(PASSWORD_RESET_PUBLIC_MESSAGE);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <Label htmlFor="forgot-password-email">Email address</Label>
      <Input
        id="forgot-password-email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
        aria-describedby={message || offline ? 'forgot-password-status' : undefined}
      />
      {message ? (
        <output id="forgot-password-status" className="text-sm text-foreground" aria-live="polite">
          {message}
        </output>
      ) : null}
      {offline ? (
        <p id="forgot-password-status" className="text-sm text-destructive" role="alert">
          We couldn&apos;t reach PaidQuick. Check your connection and try again.
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Sending…' : 'Send reset link'}
      </Button>
    </form>
  );
}
