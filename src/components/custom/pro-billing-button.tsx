// @polsia:user-owned — authenticated hosted billing portal action.

'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import { proPortalResponseSchema } from '@/lib/contracts/pro';

type ProBillingButtonProps = {
  className?: string;
};

export function ProBillingButton({ className }: ProBillingButtonProps) {
  const [pending, setPending] = useState(false);

  async function openPortal() {
    setPending(true);
    try {
      const result = await apiFetch('/api/pro/portal', {
        method: 'POST',
        schema: proPortalResponseSchema,
      });
      window.location.assign(result.url);
    } catch {
      toast.error('Billing management is unavailable right now. Please try again shortly.');
      setPending(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={openPortal}
      disabled={pending}
      className={className}
    >
      {pending ? 'Opening billing…' : 'Manage billing / Cancel'}
    </Button>
  );
}
