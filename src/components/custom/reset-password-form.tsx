// @polsia:user-owned
'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/lib/auth-client';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/password-reset';

const INVALID_TOKEN_MESSAGE = 'This reset link is invalid, expired, or has already been used.';

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const hasInvalidToken = !token || searchParams.get('error') === 'INVALID_TOKEN';
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>(
    hasInvalidToken ? INVALID_TOKEN_MESSAGE : undefined,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);

    if (!token || searchParams.get('error') === 'INVALID_TOKEN') {
      setError(INVALID_TOKEN_MESSAGE);
      return;
    }
    if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
      setError(
        `Your password must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH} characters.`,
      );
      return;
    }
    if (password !== confirmation) {
      setError('The passwords do not match.');
      return;
    }

    setPending(true);
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) {
        setError(INVALID_TOKEN_MESSAGE);
        return;
      }
      window.location.assign('/login?reset=success');
    } catch {
      setError(INVALID_TOKEN_MESSAGE);
    } finally {
      setPending(false);
    }
  }

  if (hasInvalidToken) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-destructive" role="alert">
          {INVALID_TOKEN_MESSAGE}
        </p>
        <Button asChild className="w-full">
          <Link href="/forgot-password">Request a new reset link</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <Label htmlFor="reset-password-new">New password</Label>
      <Input
        id="reset-password-new"
        name="new-password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
        minLength={PASSWORD_MIN_LENGTH}
        maxLength={PASSWORD_MAX_LENGTH}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'reset-password-error' : undefined}
      />
      <Label htmlFor="reset-password-confirm">Confirm new password</Label>
      <Input
        id="reset-password-confirm"
        name="confirm-password"
        type="password"
        autoComplete="new-password"
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        required
        minLength={PASSWORD_MIN_LENGTH}
        maxLength={PASSWORD_MAX_LENGTH}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'reset-password-error' : undefined}
      />
      {error ? (
        <p id="reset-password-error" className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? 'Updating password…' : 'Update password'}
      </Button>
    </form>
  );
}
