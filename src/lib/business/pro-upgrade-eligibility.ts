// @polsia:user-owned — pure consent, deduplication, and eligibility rules.

import { isInvalidEmailAddress } from '@/lib/business/signup-report-rules';

export type CampaignPlan = 'free' | 'pro_trial' | 'paying_pro' | 'unavailable';
export type CampaignSource = 'guest' | 'signed_in' | 'guest_and_signed_in';
export type CampaignConsentState =
  | 'affirmative_guest'
  | 'affirmative_account'
  | 'missing'
  | 'unsubscribed';

export interface CampaignGuestRecord {
  id: string;
  email: string;
  accessTokenHash: string;
  createdAt: Date;
  verifiedAt: Date | null;
  marketingOptIn: boolean;
  marketingOptedOutAt: Date | null;
}

export interface CampaignUserRecord {
  id: string;
  email: string;
}

/** The sign-up checkbox (AccountMarketingConsent), the same record the Signup report shows. */
export interface CampaignAccountConsentRecord {
  userId: string;
  marketingOptIn: boolean;
  marketingOptedOutAt: Date | null;
}

export interface UsageDetails {
  used: number;
  reserved: number;
}

const FREE_PDF_LIMIT = 3;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export interface CampaignRecipientDraft {
  email: string;
  source: CampaignSource;
  sourceIds: { guestSessionIds: string[]; userIds: string[] };
  plan: CampaignPlan;
  pdfUsage: {
    limit: number;
    guest: UsageDetails;
    signedIn: Array<UsageDetails & { userId: string }>;
  };
  affirmativeConsent: boolean;
  consentState: CampaignConsentState;
  unsubscribed: boolean;
  eligible: boolean;
  exclusionReason: string | null;
  unsubscribeSessionId: string | null;
  /** Used for the unsubscribe link when consent comes only from the account (not persisted). */
  unsubscribeUserId: string | null;
}

export function buildCampaignRecipientDrafts(input: {
  guests: readonly CampaignGuestRecord[];
  users: readonly CampaignUserRecord[];
  plansByEmail: ReadonlyMap<string, CampaignPlan>;
  guestUsageByEmail: ReadonlyMap<string, UsageDetails>;
  signedInUsageByUserId: ReadonlyMap<string, UsageDetails>;
  accountConsents?: readonly CampaignAccountConsentRecord[];
}): CampaignRecipientDraft[] {
  const accountConsentByUser = new Map(
    (input.accountConsents ?? []).map((consent) => [consent.userId, consent]),
  );
  const emails = new Set<string>();
  const guestsInScope = input.guests.filter((guest) => !isInvalidEmailAddress(guest.email));
  const usersInScope = input.users.filter((user) => !isInvalidEmailAddress(user.email));
  for (const guest of guestsInScope) emails.add(normalizeEmail(guest.email));
  for (const user of usersInScope) emails.add(normalizeEmail(user.email));

  return [...emails].sort().map((email) => {
    const guests = guestsInScope.filter((guest) => normalizeEmail(guest.email) === email);
    const users = usersInScope.filter((user) => normalizeEmail(user.email) === email);
    const plan = input.plansByEmail.get(email) ?? 'unavailable';
    const accountConsents = users
      .map((user) => accountConsentByUser.get(user.id))
      .filter((consent): consent is CampaignAccountConsentRecord => Boolean(consent));
    // An opt-out anywhere (guest invoice link or account) suppresses the email address everywhere.
    const unsubscribed =
      guests.some((guest) => Boolean(guest.marketingOptedOutAt)) ||
      accountConsents.some((consent) => Boolean(consent.marketingOptedOutAt));
    const affirmativeGuest = guests.some(
      (guest) => guest.marketingOptIn && Boolean(guest.verifiedAt) && !guest.marketingOptedOutAt,
    );
    const affirmativeAccount = accountConsents.find(
      (consent) => consent.marketingOptIn && !consent.marketingOptedOutAt,
    );
    const affirmativeConsent = affirmativeGuest || Boolean(affirmativeAccount);
    const consentState: CampaignConsentState = unsubscribed
      ? 'unsubscribed'
      : affirmativeGuest
        ? 'affirmative_guest'
        : affirmativeAccount
          ? 'affirmative_account'
          : 'missing';
    const source: CampaignSource =
      guests.length > 0 && users.length > 0
        ? 'guest_and_signed_in'
        : guests.length > 0
          ? 'guest'
          : 'signed_in';
    const signedIn = users.map((user) => ({
      userId: user.id,
      ...(input.signedInUsageByUserId.get(user.id) ?? { used: 0, reserved: 0 }),
    }));
    const pdfUsage = {
      limit: FREE_PDF_LIMIT,
      guest: input.guestUsageByEmail.get(email) ?? { used: 0, reserved: 0 },
      signedIn,
    };

    let exclusionReason: string | null = null;
    if (unsubscribed) {
      exclusionReason = 'Recipient has unsubscribed from PaidQuick promotional email.';
    } else if (plan === 'pro_trial') {
      exclusionReason = 'Recipient is already in a Pro trial.';
    } else if (plan === 'paying_pro') {
      exclusionReason = 'Recipient already has a paying Pro subscription.';
    } else if (plan === 'unavailable') {
      exclusionReason = 'Billing status is unavailable; the recipient was not inferred to be free.';
    } else if (!affirmativeConsent) {
      exclusionReason =
        users.length > 0 && guests.length === 0
          ? 'Account did not tick the marketing checkbox at sign-up.'
          : guests.some((guest) => guest.marketingOptIn && !guest.verifiedAt)
            ? 'Marketing consent exists only on an unverified guest invoice request.'
            : 'No affirmative marketing consent is recorded.';
    }

    const unsubscribeSession = guests
      .filter(
        (guest) => guest.marketingOptIn && Boolean(guest.verifiedAt) && !guest.marketingOptedOutAt,
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];

    return {
      email,
      source,
      sourceIds: {
        guestSessionIds: guests.map((guest) => guest.id),
        userIds: users.map((user) => user.id),
      },
      plan,
      pdfUsage,
      affirmativeConsent,
      consentState,
      unsubscribed,
      eligible: !exclusionReason,
      exclusionReason,
      unsubscribeSessionId: unsubscribeSession?.id ?? null,
      unsubscribeUserId: unsubscribeSession ? null : (affirmativeAccount?.userId ?? null),
    };
  });
}
