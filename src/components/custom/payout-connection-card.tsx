// @polsia:user-owned — payout connection status island.
'use client';

import { Link2, LoaderCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import { payoutStatusResponseSchema } from '@/lib/contracts/invoice-payments';

type PayoutStatus = ReturnType<typeof payoutStatusResponseSchema.parse>;

export function PayoutConnectionCard() {
  const [status, setStatus] = useState<PayoutStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStatus(await apiFetch('/api/payouts/status', { schema: payoutStatusResponseSchema }));
    } catch {
      setStatus({
        available: false,
        status: 'unavailable',
        message: 'Payout status is unavailable right now.',
        onboardingUrl: null,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function connect() {
    setWorking(true);
    try {
      const result = await apiFetch('/api/payouts/onboarding', {
        method: 'POST',
        schema: payoutStatusResponseSchema,
      });
      if (result.onboardingUrl) window.location.assign(result.onboardingUrl);
      else setStatus(result);
    } catch {
      await load();
    } finally {
      setWorking(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Link2 className="size-5 text-primary" aria-hidden="true" /> Payout connection
        </CardTitle>
        <CardDescription>
          PaidQuick does not manage freelancer payouts. Clients pay through the provider or
          instructions you save above.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />{' '}
            Checking payout status…
          </p>
        ) : (
          <>
            <output className="text-sm text-muted-foreground">{status?.message}</output>
            {status?.onboardingUrl ? (
              <Button type="button" onClick={() => void connect()} disabled={working}>
                {working ? 'Opening secure onboarding…' : 'Connect payouts'}
              </Button>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  disabled
                  title="Freelancer payout onboarding is not available yet."
                >
                  <Link2 aria-hidden="true" /> Connect payouts
                </Button>
                <Button type="button" variant="outline" onClick={() => void load()}>
                  <RefreshCw aria-hidden="true" /> Refresh status
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
