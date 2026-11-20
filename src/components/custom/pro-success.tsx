// @polsia:user-owned — client island for delayed Pro checkout verification.

'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ProBillingButton } from '@/components/custom/pro-billing-button';
import { ProtectedEmailLink } from '@/components/custom/protected-email-link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api-client';
import { trackMetaEvent } from '@/lib/business/meta-pixel';
import { formatProDate, getProStatusDisclosure, PRO_MONTHLY_PRICE_USD } from '@/lib/business/pro';
import { trackTikTokEvent } from '@/lib/business/tiktok-pixel';
import { type ProVerifyResponse, proVerifyResponseSchema } from '@/lib/contracts/pro';

const MAX_ATTEMPTS = 10;
const POLL_INTERVAL_MS = 1500;

type VerifyFailure = 'missing-session' | 'account-mismatch' | 'service-error';

function apiErrorCode(error: unknown): string | null {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== 'object') return null;
  if (!('error' in error.cause) || typeof error.cause.error !== 'string') return null;
  return error.cause.error;
}

export function ProSuccess() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [result, setResult] = useState<ProVerifyResponse | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [exhausted, setExhausted] = useState(false);
  const [failure, setFailure] = useState<VerifyFailure | null>(null);
  const trialEventSent = useRef(false);

  useEffect(() => {
    if (!sessionId) {
      setFailure('missing-session');
      setExhausted(true);
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;

    const poll = async () => {
      if (cancelled) return;
      attempt += 1;
      setAttempts(attempt);
      try {
        const next = await apiFetch(`/api/pro/verify?session_id=${encodeURIComponent(sessionId)}`, {
          schema: proVerifyResponseSchema,
        });
        if (cancelled) return;
        setResult(next);
        if (next.state === 'confirmed' && next.active && !trialEventSent.current) {
          trialEventSent.current = true;
          if (next.status === 'trialing') {
            trackMetaEvent(
              'StartTrial',
              {
                content_name: 'paidquick_pro_trial',
                value: 0,
                currency: 'USD',
                predicted_ltv: PRO_MONTHLY_PRICE_USD,
              },
              `trial:${sessionId}`,
            );
          }
          trackTikTokEvent('StartTrial', { content_name: 'paidquick_pro' }, `trial:${sessionId}`);
        }
        if (next.state === 'confirmed' || next.state === 'inactive' || attempt >= MAX_ATTEMPTS) {
          setExhausted(attempt >= MAX_ATTEMPTS && next.state === 'pending');
          return;
        }
      } catch (error) {
        const code = apiErrorCode(error);
        if (code === 'This checkout does not belong to this account.') {
          setFailure('account-mismatch');
          setExhausted(true);
          return;
        }
        if (attempt >= MAX_ATTEMPTS) {
          setFailure('service-error');
          setExhausted(true);
          return;
        }
      }
      if (!cancelled && attempt < MAX_ATTEMPTS) timer = setTimeout(poll, POLL_INTERVAL_MS);
    };

    void poll();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [sessionId]);

  const confirmed = result?.state === 'confirmed' && result.active;
  const inactive = result?.state === 'inactive';

  useEffect(() => {
    if (!confirmed) return;
    const timer = window.setTimeout(() => router.replace('/dashboard'), 1200);
    return () => window.clearTimeout(timer);
  }, [confirmed, router]);
  const failureTitle =
    failure === 'missing-session'
      ? 'Checkout session is missing.'
      : failure === 'account-mismatch'
        ? 'Checkout belongs to another account.'
        : failure === 'service-error'
          ? 'We could not confirm this checkout.'
          : null;
  const failureDescription =
    failure === 'missing-session'
      ? 'This success link does not include a checkout session, so no Pro access was granted.'
      : failure === 'account-mismatch'
        ? 'The verified checkout email does not match the signed-in PaidQuick account. No access was granted.'
        : failure === 'service-error'
          ? 'The billing service did not confirm this checkout after several checks. No access was granted.'
          : null;
  const exhaustedMessage =
    failure === 'missing-session' || failure === 'account-mismatch' || failure === 'service-error'
      ? failureDescription
      : `We are still waiting for the platform to confirm this checkout after ${attempts} checks. No access was granted yet. Return to Pro and try again, or contact PaidQuick if the issue continues.`;

  return (
    <section className="mx-auto flex min-h-[60vh] max-w-2xl items-center justify-center">
      <Card className="w-full border-primary/20 bg-card shadow-lg shadow-primary/10">
        <CardHeader className="space-y-3 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
            PaidQuick Pro
          </p>
          <CardTitle className="text-2xl">
            {confirmed
              ? "You're on PaidQuick Pro"
              : inactive
                ? 'Pro access was not activated.'
                : (failureTitle ?? 'Confirming your Pro plan…')}
          </CardTitle>
          <CardDescription>
            {confirmed
              ? result?.proAccessEndsAt
                ? 'Your prepaid Pro year is confirmed. Opening your Pro workspace…'
                : 'Your account is active. Opening your Pro workspace…'
              : inactive
                ? 'The checkout was found, but Pro access is not currently active. No access was granted.'
                : (failureDescription ??
                  'Stripe records the checkout first, then PaidQuick confirms the subscription. This usually takes a moment.')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 text-center">
          {confirmed ? (
            <div className="space-y-3 rounded-xl bg-secondary/60 p-5 text-sm text-secondary-foreground">
              <output className="block">
                {getProStatusDisclosure(result.status, result.currentPeriodEnd)}
              </output>
              {result.proAccessEndsAt ? (
                <>
                  {result.status === 'trialing' ? (
                    <p>
                      Your prepaid year begins after your trial and ends{' '}
                      {formatProDate(result.proAccessEndsAt)}.
                    </p>
                  ) : null}
                  <p>
                    This one-time purchase does not renew automatically. You can buy another year in
                    the 30 days before it ends.
                  </p>
                </>
              ) : (
                <p>
                  Renews automatically unless you cancel. Cancellation and billing changes are
                  completed in the hosted billing portal.
                </p>
              )}
            </div>
          ) : exhausted ? (
            <div className="space-y-3" role="alert">
              <p className="rounded-xl border border-border bg-muted/50 p-5 text-sm leading-6 text-muted-foreground">
                {exhaustedMessage}
              </p>
              <p className="text-sm text-muted-foreground">
                Support:{' '}
                <ProtectedEmailLink
                  email="support@paidquickapp.com"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                />
              </p>
            </div>
          ) : (
            <output
              className="rounded-xl bg-muted/50 p-5 text-sm text-muted-foreground"
              aria-live="polite"
            >
              Checking checkout status… ({attempts}/{MAX_ATTEMPTS})
            </output>
          )}

          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild>
              <Link href={confirmed ? '/dashboard' : '/pro'}>
                {confirmed ? 'Open Pro workspace' : 'Back to Pro'}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/profile">View account</Link>
            </Button>
            {confirmed ? <ProBillingButton /> : null}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
