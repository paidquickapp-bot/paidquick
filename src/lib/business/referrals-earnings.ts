// @polsia:user-owned — referral earnings ledger fed by polling Stripe's event log.
//
// The app has no webhooks. Every 15 minutes this reads new Stripe events from its own cursor:
//   invoice.paid (amount_paid > 0)             -> $2 per paid month of a referred Pro subscription
//   checkout.session.completed (mode=payment)  -> $10 per $39 one-time prepaid year
//   charge.refunded / charge.dispute.created   -> void (or claw back, if already paid out)
// Everything is idempotent on Stripe ids, so re-reading an event never double counts.
import 'server-only';

import type { Prisma } from '@prisma/client';
import { isProYearlyPrepaidCheckoutName, PRO_PRODUCT_NAME } from '@/lib/business/pro';
import { referralAvailableAt, referralRewardCents } from '@/lib/business/referrals-rules';
import { prisma } from '@/lib/db';
import { listStripeEvents, type StripeRawEvent } from '@/lib/stripe-billing/client';

/** Prisma P2002 (unique constraint), checked structurally so this module has no runtime Prisma import. */
function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002'
  );
}

export const REFERRAL_EVENT_TYPES = [
  'invoice.paid',
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'charge.refunded',
  'charge.dispute.created',
] as const;

export const REFERRAL_CURSOR_ID = 'stripe_events';

type Obj = Record<string, unknown>;

function obj(value: unknown): Obj | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Obj)
    : null;
}
function str(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}
function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}
/** Stripe fields that may be an id string or an expanded object. */
function idOf(value: unknown): string | null {
  return str(value) ?? str(obj(value)?.id);
}

export type ReferralStripeSignal =
  | {
      type: 'payment';
      kind: 'monthly' | 'yearly';
      email: string;
      objectId: string;
      paymentIntentId: string | null;
      chargeId: string | null;
      occurredAt: Date;
      amountPaidCents: number;
    }
  | {
      type: 'reversal';
      reason: 'refunded' | 'disputed';
      paymentIntentId: string | null;
      chargeId: string | null;
      invoiceId: string | null;
    };

function isPaidQuickProText(value: unknown): boolean {
  return typeof value === 'string' && value.includes(PRO_PRODUCT_NAME);
}

/** Subscription interval of the invoice's first line, when Stripe sent it. */
function invoiceInterval(invoice: Obj): string | null {
  const lines = obj(invoice.lines)?.data;
  if (!Array.isArray(lines)) return null;
  for (const line of lines) {
    const record = obj(line);
    const interval =
      str(obj(obj(record?.price)?.recurring)?.interval) ??
      str(obj(obj(record?.plan))?.interval) ??
      str(obj(obj(obj(record?.pricing)?.price_details)?.recurring)?.interval);
    if (interval) return interval;
  }
  return null;
}

function isProSubscriptionInvoice(invoice: Obj): boolean {
  if (!(str(invoice.subscription) || obj(invoice.parent)?.subscription_details)) {
    if (!str(invoice.billing_reason)?.startsWith('subscription')) return false;
  }
  const metadataSources = [
    obj(obj(invoice.subscription_details)?.metadata),
    obj(obj(obj(invoice.parent)?.subscription_details)?.metadata),
    obj(invoice.metadata),
  ];
  for (const metadata of metadataSources) {
    if (!metadata) continue;
    if (metadata.pro_plan === 'monthly' || metadata.pro_plan === 'annual') return true;
    if (isPaidQuickProText(metadata.pq_product_name)) return true;
  }
  const lines = obj(invoice.lines)?.data;
  return Array.isArray(lines) && lines.some((line) => isPaidQuickProText(obj(line)?.description));
}

function invoicePaymentIds(invoice: Obj): {
  paymentIntentId: string | null;
  chargeId: string | null;
} {
  let paymentIntentId = idOf(invoice.payment_intent);
  let chargeId = idOf(invoice.charge);
  const payments = obj(invoice.payments)?.data;
  if (Array.isArray(payments)) {
    for (const entry of payments) {
      const payment = obj(obj(entry)?.payment);
      paymentIntentId ??= idOf(payment?.payment_intent);
      chargeId ??= idOf(payment?.charge);
    }
  }
  return { paymentIntentId, chargeId };
}

/** Pure mapping from one Stripe event to what it means for referral earnings (or null). */
export function classifyReferralStripeEvent(event: StripeRawEvent): ReferralStripeSignal | null {
  const object = obj(event.data?.object);
  if (!object) return null;

  if (event.type === 'invoice.paid') {
    const amountPaid = num(object.amount_paid);
    if (amountPaid <= 0) return null; // $0 trial invoices never earn.
    if (!isProSubscriptionInvoice(object)) return null;
    const email = str(object.customer_email);
    const objectId = str(object.id);
    if (!email || !objectId) return null;
    const paidAt = num(obj(object.status_transitions)?.paid_at) || event.created;
    return {
      type: 'payment',
      kind: invoiceInterval(object) === 'year' ? 'yearly' : 'monthly',
      email,
      objectId,
      ...invoicePaymentIds(object),
      occurredAt: new Date(paidAt * 1000),
      amountPaidCents: amountPaid,
    };
  }

  if (
    event.type === 'checkout.session.completed' ||
    event.type === 'checkout.session.async_payment_succeeded'
  ) {
    // Subscriptions are counted from invoice.paid only, so the first month is never doubled.
    if (object.mode !== 'payment' || object.payment_status !== 'paid') return null;
    const amount = num(object.amount_total);
    if (amount <= 0) return null;
    const metadata = obj(object.metadata);
    const yearly =
      metadata?.pro_plan === 'annual' ||
      isProYearlyPrepaidCheckoutName(str(metadata?.pq_product_name));
    if (!yearly) return null;
    const email = str(obj(object.customer_details)?.email) ?? str(object.customer_email);
    const objectId = str(object.id);
    if (!email || !objectId) return null;
    return {
      type: 'payment',
      kind: 'yearly',
      email,
      objectId,
      paymentIntentId: idOf(object.payment_intent),
      chargeId: null,
      occurredAt: new Date(event.created * 1000),
      amountPaidCents: amount,
    };
  }

  if (event.type === 'charge.refunded') {
    if (num(object.amount_refunded) <= 0 && object.refunded !== true) return null;
    return {
      type: 'reversal',
      reason: 'refunded',
      paymentIntentId: idOf(object.payment_intent),
      chargeId: str(object.id),
      invoiceId: idOf(object.invoice),
    };
  }

  if (event.type === 'charge.dispute.created') {
    return {
      type: 'reversal',
      reason: 'disputed',
      paymentIntentId: idOf(object.payment_intent),
      chargeId: idOf(object.charge),
      invoiceId: null,
    };
  }

  return null;
}

export type ReferralPaymentOutcome =
  | 'recorded'
  | 'duplicate'
  | 'no_user'
  | 'not_referred'
  | 'self_referral'
  | 'qa_account'
  | 'before_referral';

async function recordPayment(
  event: StripeRawEvent,
  signal: Extract<ReferralStripeSignal, { type: 'payment' }>,
): Promise<ReferralPaymentOutcome> {
  const user = await prisma.user.findFirst({
    where: { email: { equals: signal.email, mode: 'insensitive' } },
    select: { id: true },
  });
  if (!user) return 'no_user';
  const referral = await prisma.referral.findUnique({ where: { referredUserId: user.id } });
  if (!referral) return 'not_referred';
  if (referral.referrerUserId === referral.referredUserId) return 'self_referral';
  if (signal.occurredAt.getTime() < referral.createdAt.getTime()) return 'before_referral';

  const qa = await prisma.qaUserAccount.findFirst({
    where: { userId: { in: [referral.referrerUserId, referral.referredUserId] } },
    select: { id: true },
  });
  if (qa) return 'qa_account';

  // Idempotent on the event id (unique) and on the paid object (invoice / checkout session).
  const existing = await prisma.referralEarning.findFirst({
    where: {
      OR: [{ stripeEventId: event.id }, { stripeObjectId: signal.objectId, kind: signal.kind }],
    },
    select: { id: true },
  });
  if (existing) return 'duplicate';

  try {
    await prisma.referralEarning.create({
      data: {
        referralId: referral.id,
        referrerUserId: referral.referrerUserId,
        referredUserId: referral.referredUserId,
        stripeEventId: event.id,
        stripeObjectId: signal.objectId,
        stripePaymentIntentId: signal.paymentIntentId,
        stripeChargeId: signal.chargeId,
        kind: signal.kind,
        amountCents: referralRewardCents(signal.kind),
        status: 'pending',
        occurredAt: signal.occurredAt,
        availableAt: referralAvailableAt(signal.occurredAt),
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return 'duplicate';
    }
    throw error;
  }
  return 'recorded';
}

async function recordReversal(
  event: StripeRawEvent,
  signal: Extract<ReferralStripeSignal, { type: 'reversal' }>,
): Promise<number> {
  const matchers: Prisma.ReferralEarningWhereInput[] = [];
  if (signal.paymentIntentId) matchers.push({ stripePaymentIntentId: signal.paymentIntentId });
  if (signal.chargeId) matchers.push({ stripeChargeId: signal.chargeId });
  if (signal.invoiceId) matchers.push({ stripeObjectId: signal.invoiceId });
  if (matchers.length === 0) return 0;

  const earnings = await prisma.referralEarning.findMany({
    where: { OR: matchers, kind: { in: ['monthly', 'yearly'] } },
  });
  let changed = 0;
  for (const earning of earnings) {
    if (earning.status === 'voided') continue;
    if (earning.status === 'pending' || (earning.status === 'available' && !earning.payoutId)) {
      const result = await prisma.referralEarning.updateMany({
        where: { id: earning.id, status: earning.status, payoutId: null },
        data: { status: 'voided', voidReason: signal.reason },
      });
      changed += result.count;
      continue;
    }
    // Already paid (or inside a payout in progress): keep history and offset the next payout.
    const clawback = await prisma.referralEarning.findFirst({
      where: { clawbackOfId: earning.id },
      select: { id: true },
    });
    if (clawback) continue;
    try {
      await prisma.referralEarning.create({
        data: {
          referralId: earning.referralId,
          referrerUserId: earning.referrerUserId,
          referredUserId: earning.referredUserId,
          stripeEventId: `${event.id}:${earning.id}`,
          stripeObjectId: earning.stripeObjectId,
          stripePaymentIntentId: earning.stripePaymentIntentId,
          stripeChargeId: earning.stripeChargeId,
          kind: 'clawback',
          amountCents: -Math.abs(earning.amountCents),
          status: 'available',
          occurredAt: new Date(event.created * 1000),
          availableAt: new Date(event.created * 1000),
          clawbackOfId: earning.id,
          voidReason: signal.reason,
        },
      });
      await prisma.referralEarning.update({
        where: { id: earning.id },
        data: { voidReason: `${signal.reason}_after_payout` },
      });
      changed += 1;
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }
    }
  }
  return changed;
}

/** Moves every pending earning whose 30-day hold has passed to "available". */
export async function releaseHeldReferralEarnings(now: Date = new Date()): Promise<number> {
  const result = await prisma.referralEarning.updateMany({
    where: { status: 'pending', availableAt: { lte: now } },
    data: { status: 'available' },
  });
  return result.count;
}

export interface ReferralReconcileResult {
  events: number;
  recorded: number;
  reversed: number;
  released: number;
  cursor: number;
}

/** Polls Stripe from the persistent cursor and applies each event idempotently. */
export async function reconcileReferralEarnings(
  now: Date = new Date(),
): Promise<ReferralReconcileResult> {
  const cursorRow = await prisma.referralCursor.findUnique({ where: { id: REFERRAL_CURSOR_ID } });
  // Re-read the cursor's own second: same-second events are safe because writes are idempotent.
  const since = cursorRow?.lastEventCreated ?? 0;
  const events = await listStripeEvents({ types: [...REFERRAL_EVENT_TYPES], createdGte: since });

  let recorded = 0;
  let reversed = 0;
  let cursor = since;
  let lastEventId = cursorRow?.lastEventId ?? null;
  for (const event of events) {
    const signal = classifyReferralStripeEvent(event);
    if (signal?.type === 'payment') {
      if ((await recordPayment(event, signal)) === 'recorded') recorded += 1;
    } else if (signal?.type === 'reversal') {
      reversed += await recordReversal(event, signal);
    }
    cursor = Math.max(cursor, event.created);
    lastEventId = event.id;
  }

  await prisma.referralCursor.upsert({
    where: { id: REFERRAL_CURSOR_ID },
    create: { id: REFERRAL_CURSOR_ID, lastEventCreated: cursor, lastEventId },
    update: { lastEventCreated: cursor, lastEventId },
  });

  const released = await releaseHeldReferralEarnings(now);
  return { events: events.length, recorded, reversed, released, cursor };
}
