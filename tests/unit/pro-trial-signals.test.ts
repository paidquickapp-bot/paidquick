// @polsia:user-owned — repeat-trial normalization and threshold checks.
import { describe, expect, it } from 'vitest';
import {
  isRepeatTrialSignalMatch,
  normalizedTrialSignalValues,
} from '@/lib/business/pro-trial-signals';

describe('Pro trial repeat screening signals', () => {
  it('flags only when at least two prior-trial signals match', () => {
    const current = {
      paymentHandleHash: 'payment-a',
      browserHash: 'browser-a',
      phoneHash: 'phone-a',
      businessNameHash: 'business-a',
    };

    expect(
      isRepeatTrialSignalMatch(current, {
        paymentHandleHash: 'payment-a',
      }),
    ).toBe(false);
    expect(
      isRepeatTrialSignalMatch(current, {
        paymentHandleHash: 'payment-a',
        browserHash: 'browser-a',
      }),
    ).toBe(true);
  });

  it('normalizes business punctuation, case, LLC, and Inc', () => {
    const first = normalizedTrialSignalValues({ businessName: 'Acme, LLC' });
    const second = normalizedTrialSignalValues({ businessName: 'ACME Inc.' });
    expect(first.businessNameHash).toBe('acme');
    expect(second.businessNameHash).toBe(first.businessNameHash);
  });
});
