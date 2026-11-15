// @polsia:user-owned — account (sign-up checkbox) consent now counts, matching the Signup report.
import { describe, expect, it } from 'vitest';
import { buildCampaignRecipientDrafts } from '@/lib/business/pro-upgrade-eligibility';

const plans = new Map([
  ['opted@example.test', 'free' as const],
  ['notick@example.test', 'free' as const],
  ['out@example.test', 'free' as const],
  ['both@example.test', 'free' as const],
]);

const base = {
  plansByEmail: plans,
  guestUsageByEmail: new Map(),
  signedInUsageByUserId: new Map(),
};

describe('Pro upgrade campaign: account marketing consent', () => {
  it('treats an account that ticked marketing at sign-up as consented, with an account unsubscribe link', () => {
    const [recipient] = buildCampaignRecipientDrafts({
      ...base,
      guests: [],
      users: [{ id: 'u1', email: 'opted@example.test' }],
      accountConsents: [{ userId: 'u1', marketingOptIn: true, marketingOptedOutAt: null }],
    });
    expect(recipient).toMatchObject({
      eligible: true,
      affirmativeConsent: true,
      consentState: 'affirmative_account',
      unsubscribeSessionId: null,
      unsubscribeUserId: 'u1',
    });
  });

  it('excludes an account that did not tick the box', () => {
    const [recipient] = buildCampaignRecipientDrafts({
      ...base,
      guests: [],
      users: [{ id: 'u2', email: 'notick@example.test' }],
      accountConsents: [{ userId: 'u2', marketingOptIn: false, marketingOptedOutAt: null }],
    });
    expect(recipient).toMatchObject({
      eligible: false,
      consentState: 'missing',
      exclusionReason: 'Account did not tick the marketing checkbox at sign-up.',
    });
  });

  it('an account opt-out suppresses the address even when a guest invoice opted in', () => {
    const [recipient] = buildCampaignRecipientDrafts({
      ...base,
      guests: [
        {
          id: 'g1',
          email: 'out@example.test',
          accessTokenHash: 'h',
          createdAt: new Date('2026-10-01T00:00:00Z'),
          verifiedAt: new Date('2026-10-01T01:00:00Z'),
          marketingOptIn: true,
          marketingOptedOutAt: null,
        },
      ],
      users: [{ id: 'u3', email: 'out@example.test' }],
      accountConsents: [{ userId: 'u3', marketingOptIn: false, marketingOptedOutAt: new Date() }],
    });
    expect(recipient).toMatchObject({
      eligible: false,
      unsubscribed: true,
      consentState: 'unsubscribed',
    });
  });

  it('prefers the guest unsubscribe link when both sources consent', () => {
    const [recipient] = buildCampaignRecipientDrafts({
      ...base,
      guests: [
        {
          id: 'g2',
          email: 'both@example.test',
          accessTokenHash: 'h',
          createdAt: new Date('2026-10-01T00:00:00Z'),
          verifiedAt: new Date('2026-10-01T01:00:00Z'),
          marketingOptIn: true,
          marketingOptedOutAt: null,
        },
      ],
      users: [{ id: 'u4', email: 'both@example.test' }],
      accountConsents: [{ userId: 'u4', marketingOptIn: true, marketingOptedOutAt: null }],
    });
    expect(recipient).toMatchObject({
      eligible: true,
      consentState: 'affirmative_guest',
      unsubscribeSessionId: 'g2',
      unsubscribeUserId: null,
    });
  });
});
