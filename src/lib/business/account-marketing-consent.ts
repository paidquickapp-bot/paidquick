// @polsia:user-owned — account consent persistence and owner-only signup alert.

import 'server-only';

import { sendOwnerLeadAlert } from '@/lib/business/owner-lead-alert';
import { prisma } from '@/lib/db';

export async function recordAccountSignupConsentAndAlert(
  user: { id: string; email: string; createdAt: Date },
  headers?: Headers,
): Promise<void> {
  const marketingOptIn = headers?.get('x-paidquick-marketing-opt-in') === 'true';
  const consentAt = marketingOptIn ? new Date() : null;

  await prisma.accountMarketingConsent.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      marketingOptIn,
      marketingOptedInAt: consentAt,
    },
    update: {
      marketingOptIn,
      marketingOptedInAt: consentAt,
      marketingOptedOutAt: null,
    },
  });

  await sendOwnerLeadAlert({
    email: user.email,
    occurredAt: user.createdAt,
    status: 'account',
    marketingOptIn,
    marketingOptedOutAt: null,
  });
}
