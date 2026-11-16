// @polsia:user-owned — reviewed Pro-upgrade campaign snapshot and send service.
import 'server-only';

import type { Prisma } from '@prisma/client';
import { accountMarketingUnsubscribeToken } from '@/lib/business/account-marketing-unsubscribe';
import { getBillingStatus } from '@/lib/business/billing-status';
import { canonicalUrl } from '@/lib/business/canonical-url';
import { proUpgradeCampaignEmail } from '@/lib/business/guest-invoice-email';
import { guestInvoiceUnsubscribeToken } from '@/lib/business/guest-invoice-follow-up';
import {
  invoiceUsageIdentityForEmail,
  invoiceUsageMonthKey,
  normalizeInvoiceUsageEmail,
} from '@/lib/business/invoice-pdf-usage';
import {
  buildCampaignRecipientDrafts,
  type CampaignGuestRecord,
  type CampaignPlan,
  type CampaignRecipientDraft,
  type CampaignUserRecord,
  type UsageDetails,
} from '@/lib/business/pro-upgrade-eligibility';
import { isReportExcludedEmail } from '@/lib/business/report-exclusion-rules';
import { filterSignupAccounts, isInvalidEmailAddress } from '@/lib/business/signup-report-rules';
import type { CampaignRecipient, ProUpgradeCampaign } from '@/lib/contracts/pro-upgrade-campaign';
import { prisma } from '@/lib/db';
import {
  emailProviderMessageId,
  isEmailDeliveryAccepted,
  sendLoggedEmail,
} from '@/lib/email/delivery';

type SubscriptionLookup = Awaited<ReturnType<typeof getBillingStatus>>;

function planFromSubscription(status: SubscriptionLookup): CampaignPlan {
  if (status.error) return 'unavailable';
  if (status.status === 'not_found') return 'free';
  if (status.status === 'trialing' && status.active) return 'pro_trial';
  if (status.status === 'active' && status.active) return 'paying_pro';
  return 'unavailable';
}

async function currentDrafts(now: Date): Promise<{
  drafts: CampaignRecipientDraft[];
  guests: CampaignGuestRecord[];
}> {
  const [guestRows, users, qaMarkers, exclusionRows] = await Promise.all([
    prisma.guestInvoiceSession.findMany({
      select: {
        id: true,
        email: true,
        accessTokenHash: true,
        createdAt: true,
        verifiedAt: true,
        marketingOptIn: true,
        marketingOptedOutAt: true,
      },
    }),
    prisma.user.findMany({ select: { id: true, email: true } }),
    prisma.qaUserAccount.findMany({ select: { userId: true } }),
    prisma.reportEmailExclusion.findMany({ where: { enabled: true }, select: { email: true } }),
  ]);
  // Owner/test addresses in Admin > Report exclusions never receive marketing email either.
  const excludedEmails = new Set(
    (exclusionRows ?? []).map((row) => row.email.trim().toLowerCase()),
  );
  const guests: CampaignGuestRecord[] = guestRows.filter(
    (guest) =>
      !isInvalidEmailAddress(guest.email) && !isReportExcludedEmail(guest.email, excludedEmails),
  );
  const qaUserIds = new Set(qaMarkers.map((marker) => marker.userId));
  const campaignUsers: CampaignUserRecord[] = filterSignupAccounts(users, qaUserIds).filter(
    (user) => !isReportExcludedEmail(user.email, excludedEmails),
  );
  const accountConsents = await prisma.accountMarketingConsent.findMany({
    where: { userId: { in: campaignUsers.map((user) => user.id) } },
    select: { userId: true, marketingOptIn: true, marketingOptedOutAt: true },
  });
  const emails = new Set([
    ...guests.map((guest) => normalizeInvoiceUsageEmail(guest.email)),
    ...campaignUsers.map((user) => normalizeInvoiceUsageEmail(user.email)),
  ]);
  const planEntries = await Promise.all(
    [...emails].map(async (email) => {
      try {
        return [email, planFromSubscription(await getBillingStatus({ email }))] as const;
      } catch {
        return [email, 'unavailable' as const] as const;
      }
    }),
  );
  const plansByEmail = new Map<string, CampaignPlan>(planEntries);
  const periodKey = invoiceUsageMonthKey(now);
  const identityKeys = [
    ...[...emails].map((email) => invoiceUsageIdentityForEmail(email)),
    ...campaignUsers.map((user) => `user:${user.id}`),
  ];
  const usageRows = await prisma.invoicePdfUsagePeriod.findMany({
    where: { periodKey, identityKey: { in: identityKeys } },
    select: { identityKey: true, generationCount: true, reservedCount: true },
  });
  const guestUsageByEmail = new Map<string, UsageDetails>();
  const signedInUsageByUserId = new Map<string, UsageDetails>();
  for (const row of usageRows) {
    const usage = { used: row.generationCount, reserved: row.reservedCount };
    for (const email of emails) {
      if (row.identityKey === invoiceUsageIdentityForEmail(email))
        guestUsageByEmail.set(email, usage);
    }
    if (row.identityKey.startsWith('user:'))
      signedInUsageByUserId.set(row.identityKey.slice(5), usage);
  }

  return {
    drafts: buildCampaignRecipientDrafts({
      guests,
      users: campaignUsers,
      plansByEmail,
      guestUsageByEmail,
      signedInUsageByUserId,
      accountConsents,
    }),
    guests,
  };
}

function draftToCreateData(draft: CampaignRecipientDraft, guests: readonly CampaignGuestRecord[]) {
  const unsubscribeSession = draft.unsubscribeSessionId
    ? guests.find((guest) => guest.id === draft.unsubscribeSessionId)
    : undefined;
  return {
    email: draft.email,
    source: draft.source,
    sourceIds: draft.sourceIds as Prisma.InputJsonValue,
    plan: draft.plan,
    pdfUsage: draft.pdfUsage as unknown as Prisma.InputJsonValue,
    affirmativeConsent: draft.affirmativeConsent,
    consentState: draft.consentState,
    unsubscribed: draft.unsubscribed,
    eligible: draft.eligible,
    exclusionReason: draft.exclusionReason,
    status: draft.unsubscribed ? 'suppressed' : draft.eligible ? 'eligible' : 'excluded',
    ...(unsubscribeSession ? { unsubscribeSessionId: unsubscribeSession.id } : {}),
  };
}

function summary(recipients: readonly CampaignRecipient[]): ProUpgradeCampaign['summary'] {
  const result = { total: 0, eligible: 0, excluded: 0, suppressed: 0, sent: 0, failed: 0 };
  for (const recipient of recipients) {
    result.total += 1;
    if (recipient.status === 'eligible') result.eligible += 1;
    else if (recipient.status === 'excluded') result.excluded += 1;
    else if (recipient.status === 'suppressed') result.suppressed += 1;
    else if (recipient.status === 'sent') result.sent += 1;
    else if (recipient.status === 'failed') result.failed += 1;
  }
  return result;
}

async function readCampaign(campaignId: string): Promise<ProUpgradeCampaign> {
  const [campaign, qaMarkers] = await Promise.all([
    prisma.proUpgradeCampaign.findUnique({
      where: { id: campaignId },
      include: { recipients: { orderBy: { email: 'asc' } } },
    }),
    prisma.qaUserAccount.findMany({ select: { userId: true, email: true } }),
  ]);
  if (!campaign) throw new Error('Campaign not found.');
  const qaUserIds = new Set(qaMarkers.map((marker) => marker.userId));
  const qaEmails = new Set(qaMarkers.map((marker) => normalizeInvoiceUsageEmail(marker.email)));
  const visibleRecipients = campaign.recipients.filter((recipient) => {
    if (
      isInvalidEmailAddress(recipient.email) ||
      qaEmails.has(normalizeInvoiceUsageEmail(recipient.email))
    ) {
      return false;
    }
    const sourceIds = recipient.sourceIds;
    if (!sourceIds || typeof sourceIds !== 'object' || Array.isArray(sourceIds)) return true;
    const userIds = (sourceIds as Prisma.JsonObject).userIds;
    return (
      !Array.isArray(userIds) ||
      !userIds.some((userId) => typeof userId === 'string' && qaUserIds.has(userId))
    );
  });
  const recipients: CampaignRecipient[] = visibleRecipients.map((recipient) => ({
    id: recipient.id,
    email: recipient.email,
    source: recipient.source as CampaignRecipient['source'],
    plan: recipient.plan as CampaignRecipient['plan'],
    pdfUsage: recipient.pdfUsage as CampaignRecipient['pdfUsage'],
    affirmativeConsent: recipient.affirmativeConsent,
    consentState: recipient.consentState as CampaignRecipient['consentState'],
    unsubscribed: recipient.unsubscribed,
    eligible: recipient.eligible,
    exclusionReason: recipient.exclusionReason,
    status: recipient.status as CampaignRecipient['status'],
    resultReason: recipient.resultReason,
    sentAt: recipient.sentAt?.toISOString() ?? null,
  }));
  return {
    campaignId: campaign.id,
    status: campaign.status as ProUpgradeCampaign['status'],
    previewedAt: campaign.previewedAt.toISOString(),
    reviewedAt: campaign.reviewedAt?.toISOString() ?? null,
    completedAt: campaign.completedAt?.toISOString() ?? null,
    recipients,
    summary: summary(recipients),
  };
}

export async function createProUpgradeCampaign(input: {
  adminUserId: string;
  now?: Date;
}): Promise<ProUpgradeCampaign> {
  const now = input.now ?? new Date();
  const { drafts, guests } = await currentDrafts(now);
  const campaign = await prisma.proUpgradeCampaign.create({
    data: {
      createdByUserId: input.adminUserId,
      previewedAt: now,
      recipientCount: drafts.length,
    },
  });
  await prisma.proUpgradeCampaignRecipient.createMany({
    data: drafts.map((draft) => ({
      campaignId: campaign.id,
      ...draftToCreateData(draft, guests),
    })),
  });
  return readCampaign(campaign.id);
}

export async function sendReviewedProUpgradeCampaign(input: {
  campaignId: string;
  adminUserId: string;
  now?: Date;
}): Promise<ProUpgradeCampaign> {
  const now = input.now ?? new Date();
  const campaign = await prisma.proUpgradeCampaign.findUnique({
    where: { id: input.campaignId },
    include: { recipients: { orderBy: { email: 'asc' } } },
  });
  if (!campaign) throw new Error('Campaign not found.');
  if (campaign.status !== 'preview')
    throw new Error('This campaign has already been sent or is in progress.');
  if (campaign.createdByUserId !== input.adminUserId) {
    throw new Error('Only the admin who created this preview can authorize its send.');
  }

  const claimed = await prisma.proUpgradeCampaign.updateMany({
    where: { id: campaign.id, status: 'preview' },
    data: { status: 'sending', reviewedAt: now },
  });
  if (claimed.count !== 1)
    throw new Error('This campaign has already been sent or is in progress.');
  for (const recipient of campaign.recipients) {
    if (recipient.status !== 'eligible') continue;
    const fresh = await currentDrafts(new Date());
    const current = fresh.drafts.find((draft) => draft.email === recipient.email);
    if (!current || !current.eligible) {
      await prisma.proUpgradeCampaignRecipient.update({
        where: { id: recipient.id },
        data: {
          status: current?.unsubscribed ? 'suppressed' : 'excluded',
          resultReason: current?.unsubscribed
            ? 'Recipient unsubscribed before this send.'
            : (current?.exclusionReason ?? 'Recipient is no longer eligible.'),
          unsubscribed: current?.unsubscribed ?? false,
          eligible: current?.eligible ?? false,
          exclusionReason:
            current?.exclusionReason ?? 'Recipient is no longer present in the source records.',
        },
      });
      continue;
    }
    const session = current.unsubscribeSessionId
      ? fresh.guests.find((guest) => guest.id === current.unsubscribeSessionId)
      : undefined;
    const accountUnsubscribeUserId = session ? null : current.unsubscribeUserId;
    if (!session && !accountUnsubscribeUserId) {
      await prisma.proUpgradeCampaignRecipient.update({
        where: { id: recipient.id },
        data: {
          status: 'excluded',
          resultReason: 'Affirmative consent record is no longer available.',
          eligible: false,
          exclusionReason: 'Affirmative consent record is no longer available.',
        },
      });
      continue;
    }

    await prisma.proUpgradeCampaignRecipient.update({
      where: { id: recipient.id },
      data: { status: 'sending', resultReason: null },
    });
    const unsubscribeUrl = session
      ? canonicalUrl(
          `api/guest-invoice/unsubscribe?token=${encodeURIComponent(guestInvoiceUnsubscribeToken(session))}`,
        )
      : canonicalUrl(
          `api/account-marketing/unsubscribe?token=${encodeURIComponent(
            accountMarketingUnsubscribeToken(accountUnsubscribeUserId ?? ''),
          )}`,
        );
    try {
      const result = await sendLoggedEmail({
        to: current.email,
        ...proUpgradeCampaignEmail({ unsubscribeUrl }),
      });
      if (!isEmailDeliveryAccepted(result)) {
        await prisma.proUpgradeCampaignRecipient.update({
          where: { id: recipient.id },
          data: {
            status: 'suppressed',
            resultReason: 'Email transport suppressed this recipient.',
          },
        });
        continue;
      }
      await prisma.proUpgradeCampaignRecipient.update({
        where: { id: recipient.id },
        data: {
          status: 'sent',
          sentAt: new Date(),
          externalMessageId: emailProviderMessageId(result),
        },
      });
    } catch (error) {
      await prisma.proUpgradeCampaignRecipient.update({
        where: { id: recipient.id },
        data: {
          status: 'failed',
          resultReason: error instanceof Error ? error.message : 'Email transport failed.',
        },
      });
    }
  }

  const completedAt = new Date();
  const completed = await prisma.proUpgradeCampaignRecipient.findMany({
    where: { campaignId: campaign.id },
    select: { status: true },
  });
  const counts = completed.reduce(
    (result, recipient) => {
      if (recipient.status === 'sent') result.sentCount += 1;
      else if (recipient.status === 'failed') result.failedCount += 1;
      else if (recipient.status === 'suppressed') result.suppressedCount += 1;
      else result.excludedCount += 1;
      return result;
    },
    { sentCount: 0, failedCount: 0, suppressedCount: 0, excludedCount: 0 },
  );
  await prisma.proUpgradeCampaign.update({
    where: { id: campaign.id },
    data: { status: 'completed', completedAt, ...counts },
  });
  return readCampaign(campaign.id);
}
