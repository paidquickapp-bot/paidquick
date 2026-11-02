// @polsia:user-owned — focused consent, plan, and deduplication coverage.
import { describe, expect, it } from 'vitest';
import { buildCampaignRecipientDrafts } from '@/lib/business/pro-upgrade-eligibility';

const plan = new Map([
  ['opted@example.test', 'free' as const],
  ['missing@example.test', 'free' as const],
  ['limit@example.test', 'free' as const],
  ['pro@example.test', 'paying_pro' as const],
  ['trial@example.test', 'pro_trial' as const],
  ['shared@example.test', 'free' as const],
]);

function guest(
  id: string,
  email: string,
  overrides: Partial<Parameters<typeof buildCampaignRecipientDrafts>[0]['guests'][number]> = {},
) {
  return {
    id,
    email,
    accessTokenHash: `${id}-hash`,
    createdAt: new Date('2026-10-01T00:00:00.000Z'),
    verifiedAt: new Date('2026-10-01T01:00:00.000Z'),
    marketingOptIn: true,
    marketingOptedOutAt: null,
    ...overrides,
  };
}

describe('Pro upgrade campaign eligibility', () => {
  it('deduplicates normalized guest and signed-in records and uses guest consent as the affirmative source', () => {
    const [recipient] = buildCampaignRecipientDrafts({
      guests: [guest('shared-guest', ' Shared@Example.Test ')],
      users: [{ id: 'shared-user', email: 'shared@example.test' }],
      plansByEmail: plan,
      guestUsageByEmail: new Map([['shared@example.test', { used: 3, reserved: 0 }]]),
      signedInUsageByUserId: new Map([['shared-user', { used: 1, reserved: 0 }]]),
    });

    expect(recipient).toMatchObject({
      email: 'shared@example.test',
      source: 'guest_and_signed_in',
      eligible: true,
      affirmativeConsent: true,
      pdfUsage: { limit: 3, guest: { used: 3, reserved: 0 } },
    });
    expect(recipient?.pdfUsage.signedIn).toEqual([{ userId: 'shared-user', used: 1, reserved: 0 }]);
  });

  it('excludes missing consent, Pro trial, paying Pro, and unsubscribed records', () => {
    const recipients = buildCampaignRecipientDrafts({
      guests: [
        guest('opted', 'opted@example.test'),
        guest('missing', 'missing@example.test', { marketingOptIn: false }),
        guest('pro', 'pro@example.test'),
        guest('trial', 'trial@example.test'),
        guest('unsubscribed', 'limit@example.test', { marketingOptedOutAt: new Date() }),
      ],
      users: [{ id: 'signed-in-only', email: 'missing@example.test' }],
      plansByEmail: plan,
      guestUsageByEmail: new Map(),
      signedInUsageByUserId: new Map(),
    });

    expect(recipients.find((item) => item.email === 'opted@example.test')?.eligible).toBe(true);
    expect(recipients.find((item) => item.email === 'missing@example.test')).toMatchObject({
      eligible: false,
      exclusionReason: 'No affirmative marketing consent is recorded.',
    });
    expect(recipients.find((item) => item.email === 'pro@example.test')?.exclusionReason).toContain(
      'paying Pro',
    );
    expect(
      recipients.find((item) => item.email === 'trial@example.test')?.exclusionReason,
    ).toContain('Pro trial');
    expect(recipients.find((item) => item.email === 'limit@example.test')).toMatchObject({
      eligible: false,
      consentState: 'unsubscribed',
      exclusionReason: 'Recipient has unsubscribed from PaidQuick promotional email.',
    });
  });

  it('does not infer consent from reaching the three-PDF limit', () => {
    const [recipient] = buildCampaignRecipientDrafts({
      guests: [guest('at-limit', 'missing@example.test', { marketingOptIn: false })],
      users: [],
      plansByEmail: plan,
      guestUsageByEmail: new Map([['missing@example.test', { used: 3, reserved: 0 }]]),
      signedInUsageByUserId: new Map(),
    });

    expect(recipient).toMatchObject({ eligible: false, affirmativeConsent: false });
    expect(recipient?.pdfUsage.guest.used).toBe(3);
  });

  it('omits .invalid addresses from guest and signed-in recipient drafts', () => {
    const recipients = buildCampaignRecipientDrafts({
      guests: [guest('invalid-guest', 'lead@example.invalid')],
      users: [{ id: 'invalid-user', email: 'qa@example.invalid' }],
      plansByEmail: new Map(),
      guestUsageByEmail: new Map(),
      signedInUsageByUserId: new Map(),
    });

    expect(recipients).toEqual([]);
  });
});
