import { describe, expect, it } from 'vitest';
import { isPostHogExcludedEmail } from '@/lib/business/posthog';

describe('PostHog exclusions', () => {
  it('excludes QA fixtures and the owner logins', () => {
    expect(isPostHogExcludedEmail('qa-123@example.invalid')).toBe(true);
    expect(isPostHogExcludedEmail('William.Wallace4@me.com')).toBe(true);
    expect(isPostHogExcludedEmail('wwallace66@gmail.com')).toBe(true);
  });

  it('keeps real customers and signed-out visitors', () => {
    expect(isPostHogExcludedEmail('painter@example.com')).toBe(false);
    expect(isPostHogExcludedEmail(undefined)).toBe(false);
    expect(isPostHogExcludedEmail(null)).toBe(false);
  });
});
