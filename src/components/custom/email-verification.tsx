// @polsia:user-owned
'use client';

import { useState } from 'react';
import { useDashboardCopy } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { authClient } from '@/lib/auth-client';

export function EmailVerification({
  email,
  callbackURL = '/profile',
  showHeading = true,
  showDescription = true,
}: {
  email: string;
  callbackURL?: string;
  showHeading?: boolean;
  showDescription?: boolean;
}) {
  const dashboardCopy = useDashboardCopy();
  const copy = dashboardCopy.emailVerification;
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);

  async function resend() {
    setPending(true);
    setSent(false);
    setFailed(false);
    try {
      const result = await authClient.sendVerificationEmail({ email, callbackURL });
      if (result.error) setFailed(true);
      else setSent(true);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {showHeading ? <h2 className="text-lg font-semibold">{copy.heading}</h2> : null}
      {showDescription ? (
        <p className="text-sm text-muted-foreground">{copy.description(email)}</p>
      ) : null}
      {sent ? <output>{copy.sent}</output> : null}
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          {copy.failed}
        </p>
      ) : null}
      <Button type="button" onClick={resend} disabled={pending}>
        {pending ? dashboardCopy.common.sending : copy.resend}
      </Button>
    </div>
  );
}
