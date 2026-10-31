// @polsia:user-owned — server-only payment event reconciliation and notifications.
import 'server-only';

import { canonicalUrl, hostedInvoicePath } from '@/lib/business/canonical-url';
import { ensureClientPortal } from '@/lib/business/client-portal';
import { projectLateFee } from '@/lib/business/invoice-late-fees';
import { calculateRemainingBalance } from '@/lib/business/invoice-payments';
import {
  isProYearlyPrepaidCheckoutName,
  LEGACY_PRO_HOLIDAY_MONTHLY_CHECKOUT_NAME,
  PRO_HOLIDAY_ANNUAL_PLAN_NAME,
  PRO_MONTHLY_CHECKOUT_NAME,
  PRO_MONTHLY_PRICE_USD,
  PRO_YEARLY_PRICE_USD,
} from '@/lib/business/pro';
import { grantHolidayAnnualPurchase } from '@/lib/business/pro-holiday-purchase';
import { recordInvoicePaidEvent } from '@/lib/business/product-events';
import { resolveSavedClientRecipient } from '@/lib/business/saved-client-recipient';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { paidReceiptEmail, youGotPaidEmail } from '@/lib/email/templates';
import { documentSpecSchema } from '@/lib/pdf/schema';
import { processNewPaymentEvents } from '@/lib/stripe-billing/fulfillment';
import type { PaymentEvent } from '@/lib/stripe-billing/schema';

function moneyToCents(value: number): number {
  return Math.round(value * 100);
}

async function notifyPayment(paymentId: string): Promise<void> {
  const payment = await prisma.invoicePayment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status !== 'succeeded') return;
  const invoice = await prisma.hostedInvoice.findUnique({ where: { id: payment.invoiceId } });
  if (!invoice) return;
  const recipient = await resolveSavedClientRecipient({
    userId: invoice.userId,
    clientName: invoice.clientName,
    snapshotEmail: invoice.clientEmail,
    savedClientId: invoice.savedClientId,
  });
  if (
    invoice.clientEmail !== recipient.email ||
    invoice.savedClientId !== recipient.savedClientId
  ) {
    await prisma.hostedInvoice.update({
      where: { id: invoice.id },
      data: { clientEmail: recipient.email, savedClientId: recipient.savedClientId },
    });
  }
  if (payment.clientEmail !== recipient.email) {
    await prisma.invoicePayment.update({
      where: { id: payment.id },
      data: { clientEmail: recipient.email },
    });
  }
  const portal = await ensureClientPortal({
    userId: invoice.userId,
    clientEmail: recipient.email,
    clientName: invoice.clientName,
  });

  try {
    if (!payment.clientReceiptSentAt) {
      await sendAcceptedEmail({
        to: recipient.email,
        ...paidReceiptEmail({
          clientName: invoice.clientName,
          senderName: invoice.senderName,
          invoiceNumber: invoice.invoiceNumber,
          amountCents: payment.amountCents,
          hostedUrl: canonicalUrl(hostedInvoicePath(invoice.token)),
          portalUrl: portal.portalUrl,
          language: invoice.language === 'es' ? 'es' : 'en',
        }),
      });
      await prisma.invoicePayment.update({
        where: { id: payment.id },
        data: { clientReceiptSentAt: new Date(), notificationLastError: null },
      });
    }

    const latest = await prisma.invoicePayment.findUnique({ where: { id: payment.id } });
    if (latest && !latest.freelancerNotificationSentAt) {
      await sendAcceptedEmail({
        to: latest.ownerEmail,
        ...youGotPaidEmail({
          senderName: invoice.senderName,
          clientName: invoice.clientName,
          invoiceNumber: invoice.invoiceNumber,
          amountCents: latest.amountCents,
          dashboardUrl: canonicalUrl('/dashboard/payments'),
        }),
      });
      await prisma.invoicePayment.update({
        where: { id: latest.id },
        data: { freelancerNotificationSentAt: new Date(), notificationLastError: null },
      });
    }
  } catch (error) {
    await prisma.invoicePayment.update({
      where: { id: payment.id },
      data: {
        notificationLastError: error instanceof Error ? error.message : 'Notification failed',
      },
    });
    throw error;
  }
}

export async function applyPaymentSuccess(input: {
  sessionId: string;
  grossAmountUsd?: number | null;
  eventId?: number;
}): Promise<{ paymentId: string; status: 'pending' | 'succeeded' | 'failed' } | null> {
  const payment = await prisma.invoicePayment.findUnique({
    where: { providerSessionId: input.sessionId },
  });
  if (!payment) return null;
  if (payment.status === 'failed') {
    return { paymentId: payment.id, status: 'failed' };
  }

  if (payment.status !== 'succeeded') {
    const invoice = await prisma.hostedInvoice.findUnique({ where: { id: payment.invoiceId } });
    if (!invoice) return null;
    const document = documentSpecSchema.parse(invoice.documentSpec);
    const amountCents =
      input.grossAmountUsd !== null && input.grossAmountUsd !== undefined
        ? moneyToCents(input.grossAmountUsd)
        : payment.amountCents;
    const successful = await prisma.invoicePayment.aggregate({
      where: { invoiceId: payment.invoiceId, status: 'succeeded', id: { not: payment.id } },
      _sum: { amountCents: true },
    });
    const effective = projectLateFee({
      document,
      sentAt: invoice.sentAt,
      paidCents: successful._sum.amountCents ?? 0,
      policy: invoice,
    });
    const remaining = calculateRemainingBalance(
      effective.document.totalCents ?? 0,
      successful._sum.amountCents ?? 0,
    );
    if (amountCents <= 0 || amountCents > remaining) {
      throw new Error('The verified payment amount does not fit the invoice balance.');
    }

    await prisma.invoicePayment.update({
      where: { id: payment.id },
      data: {
        amountCents,
        status: 'succeeded',
        succeededAt: new Date(),
        ...(input.eventId !== undefined ? { providerEventId: String(input.eventId) } : {}),
      },
    });
  }

  await recordInvoicePaidEvent(payment.userId, payment.id, payment.invoiceId);
  await notifyPayment(payment.id);
  return { paymentId: payment.id, status: 'succeeded' };
}

async function reconcileEvent(event: PaymentEvent): Promise<void> {
  if (event.type !== 'payment_received' || !event.stripeCheckoutSessionId) return;
  await recordHolidayAnnualSubscription(event);
  await applyPaymentSuccess({
    sessionId: event.stripeCheckoutSessionId,
    grossAmountUsd: event.grossAmountUsd,
    eventId: event.id,
  });
}

async function recordFirstProPayment(event: PaymentEvent, trackingStartedAt: Date): Promise<void> {
  const amountCents =
    event.grossAmountUsd === null || event.grossAmountUsd === undefined
      ? null
      : moneyToCents(event.grossAmountUsd);
  const description = event.description?.trim().toLocaleLowerCase();
  // Current $5 monthly plus the earlier $9 regular and $5 Holiday monthly subscriptions,
  // which keep renewing at their original prices.
  const isMonthlyPayment =
    (description === PRO_MONTHLY_CHECKOUT_NAME.toLocaleLowerCase() &&
      (amountCents === moneyToCents(PRO_MONTHLY_PRICE_USD) || amountCents === 900)) ||
    (description === LEGACY_PRO_HOLIDAY_MONTHLY_CHECKOUT_NAME.toLocaleLowerCase() &&
      amountCents === moneyToCents(PRO_MONTHLY_PRICE_USD));
  if (event.type !== 'payment_received' || !isMonthlyPayment || !event.customerEmail) {
    return;
  }

  const occurredAt = new Date(event.occurredAt);
  if (Number.isNaN(occurredAt.getTime())) return;

  const user = await prisma.user.findFirst({
    where: { email: { equals: event.customerEmail, mode: 'insensitive' } },
    select: { id: true },
  });
  if (!user) return;

  const qaAccount = await prisma.qaUserAccount.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (qaAccount) return;

  await prisma.proFirstPayment.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      paymentEventId: event.id,
      occurredAt: occurredAt.toISOString(),
      trackable: occurredAt >= trackingStartedAt,
    },
    update: {},
  });
}

/** Legacy recurring "Holiday Deal annual" subscriptions; matched by their original name. */
async function recordHolidayAnnualSubscription(event: PaymentEvent): Promise<void> {
  if (
    event.type !== 'payment_received' ||
    event.description?.trim() !== PRO_HOLIDAY_ANNUAL_PLAN_NAME ||
    event.grossAmountUsd === null ||
    event.grossAmountUsd === undefined ||
    moneyToCents(event.grossAmountUsd) !== 3900 ||
    !event.customerEmail
  ) {
    return;
  }

  const firstPaidAt = new Date(event.occurredAt);
  if (Number.isNaN(firstPaidAt.getTime())) return;
  const user = await prisma.user.findFirst({
    where: { email: { equals: event.customerEmail, mode: 'insensitive' } },
    select: { id: true },
  });
  if (!user) return;

  await prisma.proHolidayAnnualSubscriber.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      firstPaymentEventId: event.id,
      firstPaidAt,
    },
    update: {
      firstPaymentEventId: event.id,
      firstPaidAt,
    },
  });
}

async function recordHolidayAnnualPurchase(event: PaymentEvent): Promise<void> {
  if (
    event.type !== 'payment_received' ||
    !isProYearlyPrepaidCheckoutName(event.description) ||
    event.grossAmountUsd === null ||
    event.grossAmountUsd === undefined ||
    moneyToCents(event.grossAmountUsd) !== moneyToCents(PRO_YEARLY_PRICE_USD) ||
    !event.customerEmail ||
    !event.stripeCheckoutSessionId
  ) {
    return;
  }

  const paidAt = new Date(event.occurredAt);
  if (Number.isNaN(paidAt.getTime())) return;
  const user = await prisma.user.findFirst({
    where: { email: { equals: event.customerEmail, mode: 'insensitive' } },
    select: { id: true },
  });
  if (!user) return;

  await grantHolidayAnnualPurchase({
    userId: user.id,
    checkoutSessionId: event.stripeCheckoutSessionId,
    paymentEventId: event.id,
    paidAt,
  });
}

async function reconcileProPaymentEvents(): Promise<void> {
  try {
    const cursor = await prisma.proPaymentEventCursor.upsert({
      where: { id: 1 },
      create: { id: 1 },
      update: {},
    });
    const result = await processNewPaymentEvents({
      sinceCursor: cursor.cursor,
      onEvent: async (event) => {
        await recordFirstProPayment(event, cursor.trackingStartedAt);
        await recordHolidayAnnualSubscription(event);
        await recordHolidayAnnualPurchase(event);
      },
    });
    await prisma.proPaymentEventCursor.update({
      where: { id: 1 },
      data: { cursor: result.nextCursor },
    });
  } catch {
    // Pro conversion tracking stays fail-open and never blocks invoice reconciliation.
  }
}

export async function reconcileInvoicePayments(): Promise<{
  processed: number;
  nextCursor: number;
  failed?: { eventId: number; message: string };
}> {
  await reconcileProPaymentEvents();
  const cursor = await prisma.stripeBillingCursor.upsert({
    where: { id: 1 },
    create: { id: 1, cursor: 0 },
    update: {},
  });
  const result = await processNewPaymentEvents({
    sinceCursor: cursor.cursor,
    onEvent: reconcileEvent,
  });
  await prisma.stripeBillingCursor.update({
    where: { id: 1 },
    data: { cursor: result.nextCursor },
  });
  return result;
}
