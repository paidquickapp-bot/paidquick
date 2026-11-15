// @polsia:user-owned
'use client';

import { useEffect, useState } from 'react';
import styles from '@/components/custom/auth-pages.module.css';
import { useUiCopy, useUiLanguage } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiFetch } from '@/lib/api-client';
import { signUp } from '@/lib/auth-client';
import { captureCampaignAttribution } from '@/lib/business/campaign-attribution';
import { isGoogleAdsTagLoaded } from '@/lib/business/google-ads';
import { trackMetaEvent } from '@/lib/business/meta-pixel';
import { isProPlanKey, PRO_MONTHLY_PRICE_USD } from '@/lib/business/pro';
import { trackSignupEvent } from '@/lib/business/product-events-client';
import { takeSignupPrefill } from '@/lib/business/signup-prefill';
import { trackTikTokEvent } from '@/lib/business/tiktok-pixel';
import {
  trialEligibilityResponseSchema,
  trialSignalValuesSchema,
  trialStartResponseSchema,
} from '@/lib/contracts/pro-trial';

// Ad pixels send asynchronously; give a just-queued conversion a moment before a full-page
// navigation so it is not cancelled. Only waits when an event was actually queued.
const PIXEL_FLUSH_MS = 400;
function waitForPixels(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, PIXEL_FLUSH_MS));
}

// Email + password sign-up. Composes the template's base shadcn primitives
// (Button/Input/Label) styled through the theme tokens. Restyle freely — this
// file is user-owned. Calls better-auth's authClient.signUp.email; better-auth
// requires a name field, so we collect one. On success the session cookie is
// set by the catch-all route handler and the page reloads.
export function SignUpForm({ isTrialSignup = false }: { isTrialSignup?: boolean }) {
  const copy = useUiCopy().auth;
  const { language } = useUiLanguage();
  // Server messages are English; the Spanish UI shows its own wording for known cases.
  const serverMessage = (message: string | null | undefined, fallback: string) =>
    language === 'es' ? fallback : (message ?? fallback);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentHandle, setPaymentHandle] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [repeatTrialMessage, setRepeatTrialMessage] = useState<string | null>(null);

  // Business name / email the visitor typed on the free invoice (set by the after-download prompt).
  useEffect(() => {
    let sessionStore: Storage | null = null;
    try {
      sessionStore = window.sessionStorage;
    } catch {
      sessionStore = null;
    }
    const prefill = takeSignupPrefill(sessionStore);
    if (prefill.businessName) {
      const value = prefill.businessName;
      setBusinessName((current) => current || value);
    }
    if (prefill.email) {
      const value = prefill.email;
      setEmail((current) => current || value);
    }
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(undefined);
    const repeatTrialWasAcknowledged = repeatTrialMessage !== null;
    const requestedPlan = new URLSearchParams(window.location.search).get('plan');
    const plan = isProPlanKey(requestedPlan) ? requestedPlan : null;
    const signals = trialSignalValuesSchema.parse({ businessName, phone, paymentHandle });

    if (isTrialSignup) {
      try {
        const eligibility = await apiFetch('/api/pro/trial/eligibility', {
          method: 'POST',
          body: JSON.stringify({ email, ...signals }),
          schema: trialEligibilityResponseSchema,
        });
        if (eligibility.status === 'disposable_email') {
          setError(serverMessage(eligibility.message, copy.disposableEmail));
          setRepeatTrialMessage(null);
          setPending(false);
          return;
        }
        if (eligibility.status === 'repeat_trial') {
          const message = serverMessage(eligibility.message, copy.repeatTrial);
          setRepeatTrialMessage(message);
          if (!repeatTrialWasAcknowledged) {
            setPending(false);
            return;
          }
        } else {
          setRepeatTrialMessage(null);
        }
      } catch {
        setError(copy.eligibilityError);
        setPending(false);
        return;
      }
    }

    captureCampaignAttribution(window.location.search);
    // Only same-site dashboard paths are honored (e.g. /refer -> /dashboard/refer).
    const requestedNext = new URLSearchParams(window.location.search).get('next');
    const destination =
      requestedNext && /^\/(?:dashboard(?:\/[a-z-]+)?|invoice)$/.test(requestedNext)
        ? requestedNext
        : '/dashboard';
    trackTikTokEvent('RegistrationStart', { content_name: 'paidquick_account' });
    const { error: signUpError } = await signUp.email({
      name,
      email,
      password,
      callbackURL: destination,
      fetchOptions: {
        headers: {
          'x-paidquick-marketing-opt-in': marketingOptIn ? 'true' : 'false',
        },
      },
    });
    if (signUpError) {
      setPending(false);
      setError(serverMessage(signUpError.message, copy.signUpError));
      return;
    }
    trackSignupEvent();
    const tiktokRegistration = trackTikTokEvent('CompleteRegistration', {
      content_name: 'paidquick_account',
    });
    const metaRegistration = trackMetaEvent('CompleteRegistration', {
      content_name: 'paidquick_account_signup',
    });
    // A cookieless Google Ads Sign-up conversion (Consent Mode v2, visitor has not chosen yet)
    // is queued even when Meta/TikTok report false, so wait for it too before navigating away.
    const registrationTracked = tiktokRegistration || metaRegistration || isGoogleAdsTagLoaded();
    if (isTrialSignup && plan) {
      try {
        const trial = await apiFetch('/api/pro/trial/start', {
          method: 'POST',
          body: JSON.stringify(signals),
          schema: trialStartResponseSchema,
        });
        if (trial.trialFlagged) {
          window.location.assign('/pro?trial=repeat');
          return;
        }
        if (trial.status === 'trialing' || trial.status === 'paid') {
          if (trial.status === 'trialing') {
            // The no-card trial starts here, not through Stripe checkout, so /pro/success never
            // fires StartTrial for it. Fire it once per trial (same event id on retries).
            const eventId = `no-card-trial:${trial.trialEndsAt ?? 'started'}`;
            const tiktokTrial = trackTikTokEvent(
              'StartTrial',
              { content_name: 'paidquick_pro' },
              eventId,
            );
            const metaTrial = trackMetaEvent(
              'StartTrial',
              {
                content_name: 'paidquick_pro_trial',
                value: 0,
                currency: 'USD',
                predicted_ltv: PRO_MONTHLY_PRICE_USD,
              },
              eventId,
            );
            if (tiktokTrial || metaTrial) await waitForPixels();
          }
          // The Sign-up conversion (and a cookieless Google one) was queued above; give it time to
          // leave before this page unloads. Most Google Ads clicks reach sign-up through this path.
          if (registrationTracked || isGoogleAdsTagLoaded()) await waitForPixels();
          // From the after-download offer (next=/invoice) the restored invoice is ready to send.
          window.location.assign(destination);
          return;
        }
        window.location.assign('/pro?trial=start-failed');
        return;
      } catch {
        window.location.assign('/pro?trial=start-failed');
        return;
      }
    }
    if (registrationTracked) await waitForPixels();
    setPending(false);
    window.location.assign(destination);
  }

  return (
    <form onSubmit={handleSubmit} className={`flex flex-col gap-3 ${styles.form}`} noValidate>
      <Label htmlFor="sign-up-name">{copy.name}</Label>
      <Input
        id="sign-up-name"
        name="name"
        type="text"
        autoComplete="name"
        className={styles.input}
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        aria-invalid={error ? true : undefined}
      />
      <Label htmlFor="sign-up-email">{copy.email}</Label>
      <Input
        id="sign-up-email"
        name="email"
        type="email"
        autoComplete="email"
        className={styles.input}
        placeholder="you@example.com"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setRepeatTrialMessage(null);
        }}
        required
        aria-invalid={error ? true : undefined}
      />
      {isTrialSignup ? (
        <>
          <Label htmlFor="sign-up-business-name">{copy.businessName}</Label>
          <Input
            id="sign-up-business-name"
            name="businessName"
            type="text"
            autoComplete="organization"
            className={styles.input}
            value={businessName}
            onChange={(e) => {
              setBusinessName(e.target.value);
              setRepeatTrialMessage(null);
            }}
            maxLength={120}
          />
          <Label htmlFor="sign-up-phone">{copy.phone}</Label>
          <Input
            id="sign-up-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            className={styles.input}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setRepeatTrialMessage(null);
            }}
            maxLength={40}
          />
          <Label htmlFor="sign-up-payment-handle">{copy.paymentHandle}</Label>
          <Input
            id="sign-up-payment-handle"
            name="paymentHandle"
            type="text"
            className={styles.input}
            value={paymentHandle}
            onChange={(e) => {
              setPaymentHandle(e.target.value);
              setRepeatTrialMessage(null);
            }}
            maxLength={200}
          />
        </>
      ) : null}
      <Label htmlFor="sign-up-password">{copy.password}</Label>
      <Input
        id="sign-up-password"
        name="password"
        type="password"
        autoComplete="new-password"
        className={styles.input}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        aria-invalid={error ? true : undefined}
      />
      <label
        htmlFor="sign-up-marketing-opt-in"
        className="flex items-start gap-2 text-sm text-muted-foreground"
      >
        <input
          id="sign-up-marketing-opt-in"
          name="marketingOptIn"
          type="checkbox"
          checked={marketingOptIn}
          onChange={(event) => setMarketingOptIn(event.target.checked)}
          disabled={pending}
          className="mt-0.5 size-4 accent-[var(--primary)]"
        />
        <span>{copy.marketing}</span>
      </label>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {repeatTrialMessage ? (
        <div className="space-y-2" role="alert">
          <p className="text-sm text-destructive">{repeatTrialMessage}</p>
          <p className="text-sm text-muted-foreground">{copy.noTrialStill}</p>
        </div>
      ) : null}
      <Button type="submit" disabled={pending} className={`w-full ${styles.submit}`}>
        {pending
          ? copy.creating
          : repeatTrialMessage
            ? copy.createWithoutTrial
            : copy.createAccount}
      </Button>
    </form>
  );
}
