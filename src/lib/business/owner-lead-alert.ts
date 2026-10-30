// @polsia:user-owned — owner-only alerts for new account and verified guest leads.

import 'server-only';

import { isEmailDeliveryAccepted, sendLoggedEmail } from '@/lib/email/delivery';
import { ownerLeadAlertEmail } from '@/lib/email/templates';

export const OWNER_LEAD_ALERT_EMAIL = 'william.wallace4@me.com';

export type MarketingConsentState = 'opted_in' | 'opted_out' | 'not_opted_in';

export function marketingConsentState(input: {
  marketingOptIn: boolean;
  marketingOptedOutAt: Date | null;
}): MarketingConsentState {
  if (input.marketingOptedOutAt) return 'opted_out';
  return input.marketingOptIn ? 'opted_in' : 'not_opted_in';
}

export async function sendOwnerLeadAlert(input: {
  email: string;
  occurredAt: Date;
  status: 'account' | 'guest';
  marketingOptIn: boolean;
  marketingOptedOutAt: Date | null;
}): Promise<void> {
  const consent = marketingConsentState(input);
  const result = await sendLoggedEmail({
    to: OWNER_LEAD_ALERT_EMAIL,
    ...ownerLeadAlertEmail({
      email: input.email,
      occurredAt: input.occurredAt,
      status: input.status,
      consent,
    }),
  });
  if (!isEmailDeliveryAccepted(result)) throw new Error('The owner lead alert was not accepted.');
}
