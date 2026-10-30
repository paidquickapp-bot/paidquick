// @polsia:user-owned
'use client';

import { useState } from 'react';
import styles from '@/components/custom/auth-pages.module.css';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiFetch } from '@/lib/api-client';
import { signUp } from '@/lib/auth-client';
import { captureCampaignAttribution } from '@/lib/business/campaign-attribution';
import { trackMetaEvent } from '@/lib/business/meta-pixel';
import { isProPlanKey } from '@/lib/business/pro';
import { startProCheckout } from '@/lib/business/pro-checkout';
import { trackSignupEvent } from '@/lib/business/product-events-client';
import { trackTikTokEvent } from '@/lib/business/tiktok-pixel';
import {
  trialEligibilityResponseSchema,
  trialSignalValuesSchema,
  trialStartResponseSchema,
} from '@/lib/contracts/pro-trial';

// Email + password sign-up. Composes the template's base shadcn primitives
// (Button/Input/Label) styled through the theme tokens. Restyle freely — this
// file is user-owned. Calls better-auth's authClient.signUp.email; better-auth
// requires a name field, so we collect one. On success the session cookie is
// set by the catch-all route handler and the page reloads.
export function SignUpForm({ isTrialSignup = false }: { isTrialSignup?: boolean }) {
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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(undefined);
    const repeatTrialWasAcknowledged = repeatTrialMessage !== null;
    const requestedPlan = new URLSearchParams(window.location.search).get('plan');
    const plan = isProPlanKey(requestedPlan) ? requestedPlan : null;
    const holidayAnnualOffer =
      plan === 'annual' &&
      new URLSearchParams(window.location.search).get('offer') === 'holiday-2026';
    const signals = trialSignalValuesSchema.parse({ businessName, phone, paymentHandle });

    if (isTrialSignup) {
      try {
        const eligibility = await apiFetch('/api/pro/trial/eligibility', {
          method: 'POST',
          body: JSON.stringify({ email, ...signals }),
          schema: trialEligibilityResponseSchema,
        });
        if (eligibility.status === 'disposable_email') {
          setError(
            eligibility.message ?? 'Use a permanent email address to start a PaidQuick trial.',
          );
          setRepeatTrialMessage(null);
          setPending(false);
          return;
        }
        if (eligibility.status === 'repeat_trial') {
          const message =
            eligibility.message ??
            "Looks like you've already had a PaidQuick trial. Pick a plan, or contact us if this is a mistake.";
          setRepeatTrialMessage(message);
          if (!repeatTrialWasAcknowledged) {
            setPending(false);
            return;
          }
        } else {
          setRepeatTrialMessage(null);
        }
      } catch {
        setError('Trial eligibility could not be checked. Please try again.');
        setPending(false);
        return;
      }
    }

    captureCampaignAttribution(window.location.search);
    const destination = '/dashboard';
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
      setError(signUpError.message ?? 'Could not create your account. Try again.');
      return;
    }
    trackSignupEvent();
    trackTikTokEvent('CompleteRegistration', { content_name: 'paidquick_account' });
    trackMetaEvent('CompleteRegistration', { content_name: 'paidquick_account_signup' });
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
          if (holidayAnnualOffer) {
            try {
              const checkout = await startProCheckout('annual', true);
              window.location.assign(checkout.kind === 'checkout' ? checkout.url : '/dashboard');
            } catch {
              window.location.assign('/pro?plan=annual');
            }
            return;
          }
          window.location.assign('/dashboard');
          return;
        }
        window.location.assign('/pro?trial=start-failed');
        return;
      } catch {
        window.location.assign('/pro?trial=start-failed');
        return;
      }
    }
    setPending(false);
    window.location.assign(destination);
  }

  return (
    <form onSubmit={handleSubmit} className={`flex flex-col gap-3 ${styles.form}`} noValidate>
      <Label htmlFor="sign-up-name">Name</Label>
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
      <Label htmlFor="sign-up-email">Email address</Label>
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
          <Label htmlFor="sign-up-business-name">Business name (optional)</Label>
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
          <Label htmlFor="sign-up-phone">Phone (optional)</Label>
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
          <Label htmlFor="sign-up-payment-handle">
            Payment handle (Venmo, Cash App, PayPal, or Zelle; optional)
          </Label>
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
      <Label htmlFor="sign-up-password">Password</Label>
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
        <span>Send me occasional PaidQuick tips and product updates. (Optional)</span>
      </label>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {repeatTrialMessage ? (
        <div className="space-y-2" role="alert">
          <p className="text-sm text-destructive">{repeatTrialMessage}</p>
          <p className="text-sm text-muted-foreground">
            You can still create an account without starting a trial.
          </p>
        </div>
      ) : null}
      <Button type="submit" disabled={pending} className={`w-full ${styles.submit}`}>
        {pending
          ? 'Creating account…'
          : repeatTrialMessage
            ? 'Create account without a trial'
            : 'Create account'}
      </Button>
    </form>
  );
}
