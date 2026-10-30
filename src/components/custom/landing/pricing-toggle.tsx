// @polsia:user-owned — client-only billing choice for the Pro pricing card.
'use client';

import { useState } from 'react';
import type { PricingPlan } from '@/lib/business/landing/types';
import { LandingAction } from './landing-action';
import styles from './pricing-toggle.module.css';

export function PricingToggle({ plan }: { plan: PricingPlan }) {
  const billing = plan.billing;
  const [interval, setInterval] = useState<'monthly' | 'annual'>(
    billing?.defaultInterval ?? 'monthly',
  );

  if (!billing) return null;

  const choice = billing[interval];
  return (
    <div className={styles.billing}>
      <fieldset className={styles.toggle}>
        <legend className={styles.legend}>Choose Pro billing interval</legend>
        <button
          type="button"
          aria-pressed={interval === 'monthly'}
          onClick={() => setInterval('monthly')}
        >
          Monthly
        </button>
        <button
          type="button"
          aria-pressed={interval === 'annual'}
          onClick={() => setInterval('annual')}
        >
          Annual
        </button>
      </fieldset>
      <div className={styles.price} aria-live="polite">
        <strong>{choice.price}</strong>
        <span>{choice.period}</span>
      </div>
      {interval === 'annual' && <p className={styles.savings}>{billing.savings}</p>}
      <LandingAction action={choice.action} />
    </div>
  );
}
