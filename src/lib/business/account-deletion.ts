// @polsia:user-owned — self-service account deletion (required by the App Store and Google Play).
//
// A signed-in user deletes their own account from /profile. Everything the account owns is
// removed: invoices, estimates, clients, settings, reminders, attachments and photos (files
// included), product events and the sign-in itself. Money records PaidQuick must keep for
// accounting (prepaid Pro purchases, referral earnings and payouts) are kept but no longer
// linked to a person. Deletion is refused while a paid subscription would keep billing.
import 'server-only';

import { getBillingStatus } from '@/lib/business/billing-status';
import { deleteSpacesObject } from '@/lib/business/expense-receipts';
import { prisma } from '@/lib/db';

export const ACCOUNT_DELETION_CONFIRM_WORD = 'DELETE';

export type DeletionBlocker =
  | { code: 'owner_account'; message: string }
  | { code: 'active_subscription'; message: string; store: 'stripe' | 'app_store' | 'google_play' }
  | { code: 'referral_balance'; message: string }
  | { code: 'billing_unavailable'; message: string };

interface DeletionUser {
  id: string;
  email: string;
  role?: string | null;
}

function isAdminRole(role: string | null | undefined): boolean {
  return (role ?? '')
    .split(',')
    .map((part) => part.trim())
    .includes('admin');
}

/** Why this account can't be deleted right now, or null when it can. */
export async function getDeletionBlocker(user: DeletionUser): Promise<DeletionBlocker | null> {
  if (isAdminRole(user.role)) {
    return {
      code: 'owner_account',
      message: 'This is the owner account for PaidQuick and cannot be deleted from here.',
    };
  }

  const store = await prisma.storeSubscription.findUnique({
    where: { userId: user.id },
    select: { active: true, store: true, expiresAt: true },
  });
  if (store?.active && (!store.expiresAt || store.expiresAt.getTime() > Date.now())) {
    const storeName = store.store === 'play_store' ? 'google_play' : 'app_store';
    return {
      code: 'active_subscription',
      store: storeName,
      message:
        storeName === 'google_play'
          ? 'Cancel your PaidQuick Pro subscription in Google Play (Subscriptions) first, then delete your account.'
          : 'Cancel your PaidQuick Pro subscription in your App Store settings (Subscriptions) first, then delete your account.',
    };
  }

  try {
    const billing = await getBillingStatus({ email: user.email });
    // Stripe 'active' or 'trialing' means a future charge. The no-card 7-day trial is stored
    // locally (ProTrial) and is not a Stripe subscription, so it does not block deletion.
    if (billing.active) {
      return {
        code: 'active_subscription',
        store: 'stripe',
        message:
          'Cancel your PaidQuick Pro subscription first (Pro > Manage billing), then delete your account.',
      };
    }
  } catch {
    return {
      code: 'billing_unavailable',
      message:
        'We could not check your subscription right now, so nothing was deleted. Please try again in a few minutes.',
    };
  }

  const owed = await prisma.referralEarning.count({
    where: { referrerUserId: user.id, status: { in: ['pending', 'available'] } },
  });
  if (owed > 0) {
    return {
      code: 'referral_balance',
      message:
        'You have Refer & Earn rewards that have not been paid yet. Email support@paidquickapp.com so we can pay them before your account is deleted.',
    };
  }

  return null;
}

/**
 * Permanently deletes one user's account and data. Callers must have checked the session and
 * getDeletionBlocker first. Files are removed after the database transaction (best effort).
 */
export async function deleteUserAccount(userId: string): Promise<{ deleted: true }> {
  const ids = { userId };
  const [attachments, photos, expenses] = await Promise.all([
    prisma.jobAttachment.findMany({ where: ids, select: { key: true } }),
    prisma.hostedInvoicePhoto.findMany({ where: ids, select: { key: true } }),
    prisma.expense.findMany({ where: ids, select: { receiptKey: true } }),
  ]);

  await prisma.$transaction(async (tx) => {
    const [hostedInvoices, schedules] = await Promise.all([
      tx.hostedInvoice.findMany({ where: ids, select: { id: true } }),
      tx.recurringInvoiceSchedule.findMany({ where: ids, select: { id: true } }),
    ]);
    const invoiceIds = hostedInvoices.map((invoice) => invoice.id);
    const scheduleIds = schedules.map((schedule) => schedule.id);
    if (invoiceIds.length > 0) {
      await tx.invoicePaymentInstructions.deleteMany({ where: { invoiceId: { in: invoiceIds } } });
    }
    if (invoiceIds.length > 0 || scheduleIds.length > 0) {
      await tx.recurringInvoiceDelivery.deleteMany({
        where: {
          OR: [
            ...(invoiceIds.length > 0 ? [{ hostedInvoiceId: { in: invoiceIds } }] : []),
            ...(scheduleIds.length > 0 ? [{ scheduleId: { in: scheduleIds } }] : []),
          ],
        },
      });
    }

    await Promise.all([
      tx.accountMarketingConsent.deleteMany({ where: ids }),
      tx.clientPortal.deleteMany({ where: ids }),
      tx.estimateDepositReport.deleteMany({ where: ids }),
      tx.estimatePayment.deleteMany({ where: ids }),
      tx.estimateCreationRequest.deleteMany({ where: ids }),
      tx.estimate.deleteMany({ where: ids }),
      tx.expense.deleteMany({ where: ids }),
      tx.hostedInvoicePhoto.deleteMany({ where: ids }),
      tx.hostedInvoice.deleteMany({ where: ids }),
      tx.incomeTaxSettings.deleteMany({ where: ids }),
      tx.invoiceBrandingSettings.deleteMany({ where: ids }),
      tx.invoiceDefaults.deleteMany({ where: ids }),
      tx.invoiceManualReminderDelivery.deleteMany({ where: ids }),
      tx.invoiceManualReminderState.deleteMany({ where: ids }),
      tx.invoiceOfflinePayment.deleteMany({ where: ids }),
      tx.invoicePayment.deleteMany({ where: ids }),
      tx.invoicePaymentReport.deleteMany({ where: ids }),
      tx.invoicePaymentSettings.deleteMany({ where: ids }),
      tx.invoicePdfDownload.deleteMany({ where: ids }),
      tx.invoicePdfUsagePeriod.deleteMany({ where: ids }),
      tx.invoiceReminderDelivery.deleteMany({ where: ids }),
      tx.invoiceReminderSettings.deleteMany({ where: ids }),
      tx.jobAttachment.deleteMany({ where: ids }),
      tx.productEvent.deleteMany({ where: ids }),
      tx.recurringInvoiceSchedule.deleteMany({ where: ids }),
      tx.savedClient.deleteMany({ where: ids }),
      tx.savedInvoiceService.deleteMany({ where: ids }),
      tx.proTrial.deleteMany({ where: ids }),
      tx.proTrialScreening.deleteMany({ where: ids }),
      tx.proFirstPayment.deleteMany({ where: ids }),
      tx.proHolidayAnnualRenewalReminder.deleteMany({ where: ids }),
      tx.proHolidayAnnualSubscriber.deleteMany({ where: ids }),
      tx.storeSubscription.deleteMany({ where: ids }),
      tx.storeSubscriptionEvent.updateMany({ where: ids, data: { userId: null } }),
      tx.referralCode.deleteMany({ where: ids }),
      tx.referralPayoutAccount.deleteMany({ where: ids }),
      tx.referral.deleteMany({
        where: { OR: [{ referrerUserId: userId }, { referredUserId: userId }] },
      }),
      tx.qaUserAccount.deleteMany({ where: ids }),
    ]);

    // Sessions and sign-in accounts cascade from the user row (auth schema onDelete: Cascade).
    await tx.user.delete({ where: { id: userId } });
  });

  const keys = new Set<string>();
  for (const row of [...attachments, ...photos]) if (row.key) keys.add(row.key);
  await Promise.all([
    ...[...keys].map((key) => deleteSpacesObject(key, 'job-photos')),
    ...expenses.map((row) => deleteSpacesObject(row.receiptKey, 'receipts')),
  ]);

  return { deleted: true };
}
