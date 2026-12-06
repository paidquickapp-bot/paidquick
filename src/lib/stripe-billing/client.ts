// @polsia:user-owned — PaidQuick replaced the framework billing proxy; keep framework upgrades from overwriting it.
// PaidQuick-owned Stripe billing client (replaces the Polsia billing proxy).
//
// Talks to the Stripe REST API directly with the owner's STRIPE_SECRET_KEY.
// The exported function names and return shapes are unchanged from the
// previous proxy client, so every caller keeps working as before.

import 'server-only';
import {
  type CheckoutSessionResult,
  type CheckoutVerificationResult,
  type CreateCheckoutSessionInput,
  type CreateCustomerPortalSessionInput,
  type CustomerPortalSessionResult,
  checkoutSessionResultSchema,
  checkoutVerificationResultSchema,
  createCheckoutSessionInputSchema,
  createCustomerPortalSessionInputSchema,
  customerPortalSessionResultSchema,
  type PaymentEventsResult,
  paymentEventsResultSchema,
  type SubscriptionStatusResult,
  subscriptionStatusResultSchema,
} from '@/lib/stripe-billing/schema';

export class StripeBillingConfigurationError extends Error {
  constructor(message = 'Stripe billing is not configured for this app.') {
    super(message);
    this.name = 'StripeBillingConfigurationError';
  }
}

export class StripeBillingNotEnabledError extends Error {
  constructor(message = 'Online payments are not enabled for this app yet.') {
    super(message);
    this.name = 'StripeBillingNotEnabledError';
  }
}

export class StripeBillingOnboardingError extends Error {
  readonly code: 'stripe_not_configured' | 'stripe_not_onboarded';

  constructor(code: 'stripe_not_configured' | 'stripe_not_onboarded') {
    super(
      code === 'stripe_not_configured'
        ? 'Stripe is not set up for this business yet.'
        : 'Stripe onboarding is incomplete for this business.',
    );
    this.name = 'StripeBillingOnboardingError';
    this.code = code;
  }
}

export interface VerifyCheckoutSessionInput {
  sessionId: string;
}

export interface GetSubscriptionStatusInput {
  email: string;
}

export interface ListPaymentEventsInput {
  /** Return events with id > sinceCursor. Persist nextCursor between calls. */
  sinceCursor?: number;
  /** 1..100, default 50. */
  limit?: number;
}

const STRIPE_API = 'https://api.stripe.com/v1';

function stripeSecretKey(): string {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new StripeBillingConfigurationError(
      'STRIPE_SECRET_KEY is missing. Add it in the hosting environment settings.',
    );
  }
  return key;
}

type FormValue = string | number | boolean | null | undefined | FormObject | FormValue[];
interface FormObject {
  [key: string]: FormValue;
}

/** Stripe-style bracketed form encoding: a[b][0][c]=1 */
export function encodeStripeForm(input: FormObject): string {
  const parts: string[] = [];
  const walk = (prefix: string, value: FormValue) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      for (const [index, item] of value.entries()) walk(`${prefix}[${index}]`, item);
      return;
    }
    if (typeof value === 'object') {
      for (const [key, nested] of Object.entries(value)) {
        walk(prefix ? `${prefix}[${key}]` : key, nested);
      }
      return;
    }
    parts.push(`${encodeURIComponent(prefix)}=${encodeURIComponent(String(value))}`);
  };
  walk('', input);
  return parts.join('&');
}

/** A non-2xx Stripe API response. `status` is the HTTP status; 4xx means Stripe answered definitively. */
export class StripeApiError extends Error {
  readonly status: number;
  readonly stripeCode: string | null;
  readonly stripeType: string | null;
  readonly stripeMessage: string;

  constructor(status: number, error?: { message?: string; code?: string; type?: string } | null) {
    const detail = error?.message ?? '';
    super(`Stripe API request failed: ${status} ${detail}`.trim());
    this.name = 'StripeApiError';
    this.status = status;
    this.stripeCode = error?.code ?? null;
    this.stripeType = error?.type ?? null;
    this.stripeMessage = detail;
  }
}

export interface StripeRequestOptions {
  /** Sent as the Idempotency-Key header on POST requests so retries never repeat a money move. */
  idempotencyKey?: string;
}

async function stripeRequest<T>(
  method: 'GET' | 'POST',
  path: string,
  params: FormObject = {},
  options: StripeRequestOptions = {},
): Promise<T> {
  const encoded = encodeStripeForm(params);
  const url =
    method === 'GET' && encoded ? `${STRIPE_API}${path}?${encoded}` : `${STRIPE_API}${path}`;
  const res = await fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${stripeSecretKey()}`,
      accept: 'application/json',
      ...(method === 'POST' ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
      ...(method === 'POST' && options.idempotencyKey
        ? { 'idempotency-key': options.idempotencyKey }
        : {}),
    },
    ...(method === 'POST' ? { body: encoded } : {}),
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
  });
  const body = (await res.json().catch(() => null)) as
    | (T & { error?: { message?: string; code?: string; type?: string } })
    | null;
  if (!res.ok || !body) {
    throw new StripeApiError(res.status, body?.error);
  }
  return body;
}

const toCents = (usd: number) => Math.round(usd * 100);
const fromCents = (cents: number | null | undefined) =>
  typeof cents === 'number' ? Math.round(cents) / 100 : null;

interface StripeLineItem {
  description?: string | null;
  price?: { product?: string | { name?: string } | null } | null;
}

interface StripeCheckoutSession {
  id: string;
  url: string | null;
  mode: 'payment' | 'subscription' | 'setup';
  status: 'open' | 'complete' | 'expired' | null;
  payment_status: 'paid' | 'unpaid' | 'no_payment_required';
  amount_total: number | null;
  created: number;
  customer_email: string | null;
  customer_details?: { email?: string | null } | null;
  metadata?: Record<string, string> | null;
  payment_intent?: string | { id: string } | null;
  shipping_details?: {
    name?: string | null;
    address?: {
      line1?: string | null;
      line2?: string | null;
      city?: string | null;
      state?: string | null;
      postal_code?: string | null;
      country?: string | null;
    } | null;
  } | null;
  line_items?: { data: StripeLineItem[] };
}

function sessionProductName(session: StripeCheckoutSession): string | null {
  if (session.metadata?.pq_product_name) return session.metadata.pq_product_name;
  const first = session.line_items?.data?.[0];
  if (!first) return null;
  if (first.description) return first.description;
  const product = first.price?.product;
  return product && typeof product === 'object' ? (product.name ?? null) : null;
}

function sessionEmail(session: StripeCheckoutSession): string | null {
  return session.customer_details?.email ?? session.customer_email ?? null;
}

export async function verifyCheckoutSession(
  input: VerifyCheckoutSessionInput,
): Promise<CheckoutVerificationResult> {
  let session: StripeCheckoutSession;
  try {
    session = await stripeRequest<StripeCheckoutSession>(
      'GET',
      `/checkout/sessions/${encodeURIComponent(input.sessionId)}`,
      { expand: ['line_items.data.price.product'] },
    );
  } catch {
    return checkoutVerificationResultSchema.parse({
      verified: false,
      error: 'Checkout session not found.',
    });
  }
  const paid =
    session.status === 'complete' &&
    (session.payment_status === 'paid' || session.payment_status === 'no_payment_required');
  if (!paid) {
    return checkoutVerificationResultSchema.parse({
      verified: false,
      error: 'Payment has not completed.',
    });
  }
  const gross = fromCents(session.amount_total) ?? 0;
  const email = sessionEmail(session);
  return checkoutVerificationResultSchema.parse({
    verified: true,
    payment: {
      amount_usd: gross,
      gross_amount_usd: gross,
      customer_email: email,
      product_name: sessionProductName(session),
      paid_at: new Date(session.created * 1000).toISOString(),
    },
  });
}

interface StripeCustomer {
  id: string;
  email: string | null;
}

interface StripeSubscription {
  id: string;
  status: string;
  created: number;
  current_period_end?: number;
  items?: {
    data: Array<{
      current_period_end?: number;
      price?: { unit_amount?: number | null; recurring?: { interval?: string } | null } | null;
    }>;
  };
  metadata?: Record<string, string> | null;
}

async function customersByEmail(email: string): Promise<StripeCustomer[]> {
  const result = await stripeRequest<{ data: StripeCustomer[] }>('GET', '/customers', {
    email,
    limit: 20,
  });
  return result.data;
}

const STATUS_RANK: Record<string, number> = {
  active: 0,
  trialing: 1,
  past_due: 2,
  unpaid: 3,
  paused: 4,
  incomplete: 5,
  canceled: 6,
  incomplete_expired: 7,
};

/**
 * Access verdict + state for one customer email: `active` is true only for
 * `active` and `trialing` subscriptions; `status` is Stripe's status verbatim,
 * or `not_found` when the email has no subscription.
 */
export async function getSubscriptionStatus(
  input: GetSubscriptionStatusInput,
): Promise<SubscriptionStatusResult> {
  const email = input.email.trim();
  if (!email) {
    return subscriptionStatusResultSchema.parse({ active: false, error: 'email is required' });
  }
  const customers = await customersByEmail(email);
  const subscriptions: StripeSubscription[] = [];
  for (const customer of customers) {
    const list = await stripeRequest<{ data: StripeSubscription[] }>('GET', '/subscriptions', {
      customer: customer.id,
      status: 'all',
      limit: 20,
    });
    subscriptions.push(...list.data);
  }
  if (subscriptions.length === 0) {
    return subscriptionStatusResultSchema.parse({ active: false, status: 'not_found' });
  }
  subscriptions.sort(
    (a, b) =>
      (STATUS_RANK[a.status] ?? 99) - (STATUS_RANK[b.status] ?? 99) || b.created - a.created,
  );
  const best = subscriptions[0] as StripeSubscription;
  const active = best.status === 'active' || best.status === 'trialing';
  if (!active) {
    return subscriptionStatusResultSchema.parse({ active: false, status: best.status });
  }
  const item = best.items?.data?.[0];
  const periodEnd = item?.current_period_end ?? best.current_period_end;
  return subscriptionStatusResultSchema.parse({
    active: true,
    status: best.status,
    plan: best.metadata?.pq_product_name ?? undefined,
    monthly_amount: fromCents(item?.price?.unit_amount) ?? undefined,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    customer_email: email,
  });
}

/**
 * Stripe Checkout session → hosted checkout URL. One-time (amount or cart) or
 * subscription (`recurring`). Amounts are computed server-side by callers.
 */
export async function createCheckoutSession(
  input: CreateCheckoutSessionInput,
): Promise<CheckoutSessionResult> {
  const parsed = createCheckoutSessionInputSchema.parse(input);
  const productName = parsed.name ?? 'PaidQuick';
  const recurring = parsed.recurring;

  const lineItems = parsed.lineItems
    ? parsed.lineItems.map((item) => ({
        quantity: item.quantity ?? 1,
        price_data: {
          currency: 'usd',
          unit_amount: toCents(item.amountUsd),
          product_data: { name: item.name },
        },
      }))
    : [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: toCents(parsed.amountUsd ?? 0),
            product_data: {
              name: productName,
              ...(parsed.description ? { description: parsed.description } : {}),
            },
            ...(recurring ? { recurring: { interval: recurring.interval } } : {}),
          },
        },
      ];

  const metadata = { ...(parsed.metadata ?? {}), pq_product_name: productName };

  const params: FormObject = {
    mode: recurring ? 'subscription' : 'payment',
    line_items: lineItems,
    success_url: parsed.successUrl,
    cancel_url: parsed.cancelUrl,
    metadata,
    customer_email: parsed.customerEmail,
    allow_promotion_codes: parsed.allowPromotionCodes,
    client_reference_id: parsed.clientReferenceId,
    locale: parsed.locale,
    billing_address_collection: parsed.billingAddressCollection,
    ...(parsed.collectPhoneNumber ? { phone_number_collection: { enabled: true } } : {}),
    ...(parsed.collectShippingAddress
      ? {
          shipping_address_collection: {
            allowed_countries: parsed.shippingCountries ?? ['US', 'CA', 'MX', 'GB', 'AU'],
          },
        }
      : {}),
    ...(recurring
      ? {
          subscription_data: {
            metadata,
            ...(parsed.trialPeriodDays ? { trial_period_days: parsed.trialPeriodDays } : {}),
          },
        }
      : {
          submit_type: parsed.submitType,
          payment_intent_data: { metadata, description: productName },
          customer_creation: 'always',
        }),
  };

  const session = await stripeRequest<StripeCheckoutSession>('POST', '/checkout/sessions', params);
  if (!session.url) throw new Error('Stripe did not return a checkout URL.');
  const total = parsed.lineItems
    ? parsed.lineItems.reduce((sum, item) => sum + item.amountUsd * (item.quantity ?? 1), 0)
    : (parsed.amountUsd ?? 0);

  return checkoutSessionResultSchema.parse({
    id: session.created,
    stripeSessionId: session.id,
    url: session.url,
    totalAmountUsd: total,
    companyReceives: total,
    platformFee: 0,
    ...(recurring ? { billingInterval: recurring.interval, recurring: true } : {}),
  });
}

/**
 * Short-lived Stripe customer portal session for an authenticated subscriber.
 * Derive customerEmail from the signed-in user, never from the browser.
 */
export async function createCustomerPortalSession(
  input: CreateCustomerPortalSessionInput,
): Promise<CustomerPortalSessionResult> {
  const parsed = createCustomerPortalSessionInputSchema.parse(input);
  const customers = await customersByEmail(parsed.customerEmail);
  const customer = customers[0];
  if (!customer) {
    throw new StripeBillingNotEnabledError('No billing account was found for this email.');
  }
  const portal = await stripeRequest<{ url: string }>('POST', '/billing_portal/sessions', {
    customer: customer.id,
    return_url: parsed.returnUrl,
  });
  return customerPortalSessionResultSchema.parse({ url: portal.url });
}

interface StripeEvent {
  id: string;
  type: string;
  created: number;
  data: { object: StripeCheckoutSession };
}

/**
 * Cursor feed of completed checkout payments, built from Stripe's event log
 * (Stripe keeps 30 days). Event ids are the Unix second the payment completed,
 * so the cursor only moves forward. Handlers must be idempotent (dedupe on
 * stripeCheckoutSessionId).
 */
export async function listPaymentEvents(
  input: ListPaymentEventsInput = {},
): Promise<PaymentEventsResult> {
  const since = input.sinceCursor ?? 0;
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 100);
  const collected: StripeEvent[] = [];
  let startingAfter: string | undefined;
  // Stripe lists newest first; page through everything newer than the cursor.
  for (let page = 0; page < 20; page++) {
    const result = await stripeRequest<{ data: StripeEvent[]; has_more: boolean }>(
      'GET',
      '/events',
      {
        types: ['checkout.session.completed', 'checkout.session.async_payment_succeeded'],
        created: { gt: since },
        limit: 100,
        ...(startingAfter ? { starting_after: startingAfter } : {}),
      },
    );
    collected.push(...result.data);
    const last = result.data.at(-1);
    if (!result.has_more || !last) break;
    startingAfter = last.id;
  }

  const paid = collected
    .filter((event) => {
      const s = event.data.object;
      return s.payment_status === 'paid' && (s.amount_total ?? 0) > 0;
    })
    .sort((a, b) => a.created - b.created);

  // Keep same-second events together so the cursor never splits them.
  const page: StripeEvent[] = [];
  for (const event of paid) {
    if (page.length >= limit && event.created !== page.at(-1)?.created) break;
    page.push(event);
  }

  const events = page.map((event) => {
    const s = event.data.object;
    const gross = fromCents(s.amount_total);
    const address = s.shipping_details?.address;
    return {
      id: event.created,
      type: 'payment_received',
      amountUsd: gross,
      grossAmountUsd: gross,
      customerEmail: sessionEmail(s),
      description: sessionProductName(s),
      stripePaymentIntentId:
        typeof s.payment_intent === 'string' ? s.payment_intent : (s.payment_intent?.id ?? null),
      stripeCheckoutSessionId: s.id,
      shipping: address
        ? {
            name: s.shipping_details?.name ?? null,
            line1: address.line1 ?? null,
            line2: address.line2 ?? null,
            city: address.city ?? null,
            state: address.state ?? null,
            postalCode: address.postal_code ?? null,
            country: address.country ?? null,
          }
        : null,
      occurredAt: new Date(event.created * 1000).toISOString(),
    };
  });

  return paymentEventsResultSchema.parse({
    events,
    nextCursor: events.at(-1)?.id ?? since,
  });
}

// ---------------------------------------------------------------------------
// Refer & Earn: raw event feed, Stripe Connect Express payouts and Pro credit.
// ---------------------------------------------------------------------------

export interface StripeRawEvent {
  id: string;
  type: string;
  created: number;
  data: { object: Record<string, unknown> };
}

export interface ListStripeEventsInput {
  types: string[];
  /** Unix seconds; events created at or after this second are returned. */
  createdGte: number;
  /** Safety bound (100 events per page). */
  maxPages?: number;
}

/** Events of the given types created at/after `createdGte`, oldest first (Stripe keeps 30 days). */
export async function listStripeEvents(input: ListStripeEventsInput): Promise<StripeRawEvent[]> {
  const collected: StripeRawEvent[] = [];
  let startingAfter: string | undefined;
  const maxPages = input.maxPages ?? 50;
  for (let page = 0; page < maxPages; page++) {
    const result = await stripeRequest<{ data: StripeRawEvent[]; has_more: boolean }>(
      'GET',
      '/events',
      {
        types: input.types,
        created: { gte: input.createdGte },
        limit: 100,
        ...(startingAfter ? { starting_after: startingAfter } : {}),
      },
    );
    collected.push(...result.data);
    const last = result.data.at(-1);
    if (!result.has_more || !last) break;
    startingAfter = last.id;
  }
  return collected.sort((a, b) => a.created - b.created || a.id.localeCompare(b.id));
}

export interface StripeConnectedAccount {
  id: string;
  details_submitted: boolean;
  payouts_enabled: boolean;
}

/** Express connected account for a referrer (US, transfers capability). */
export async function createExpressConnectedAccount(input: {
  email: string;
  userId: string;
}): Promise<StripeConnectedAccount> {
  return stripeRequest<StripeConnectedAccount>(
    'POST',
    '/accounts',
    {
      type: 'express',
      country: 'US',
      email: input.email,
      capabilities: { transfers: { requested: true } },
      metadata: { pq_user_id: input.userId, pq_purpose: 'referral_payouts' },
    },
    { idempotencyKey: `pq-referral-account-${input.userId}` },
  );
}

export async function createAccountOnboardingLink(input: {
  accountId: string;
  refreshUrl: string;
  returnUrl: string;
}): Promise<{ url: string }> {
  return stripeRequest<{ url: string }>('POST', '/account_links', {
    account: input.accountId,
    refresh_url: input.refreshUrl,
    return_url: input.returnUrl,
    type: 'account_onboarding',
  });
}

export async function retrieveConnectedAccount(accountId: string): Promise<StripeConnectedAccount> {
  return stripeRequest<StripeConnectedAccount>('GET', `/accounts/${encodeURIComponent(accountId)}`);
}

export async function createConnectTransfer(input: {
  amountCents: number;
  destination: string;
  idempotencyKey: string;
  description: string;
  metadata?: Record<string, string>;
}): Promise<{ id: string }> {
  return stripeRequest<{ id: string }>(
    'POST',
    '/transfers',
    {
      amount: input.amountCents,
      currency: 'usd',
      destination: input.destination,
      description: input.description,
      metadata: input.metadata,
    },
    { idempotencyKey: input.idempotencyKey },
  );
}

/** First Stripe customer for the email, or a new one (used for referral Pro credit). */
export async function findOrCreateCustomerByEmail(input: {
  email: string;
  userId: string;
}): Promise<string> {
  const existing = await customersByEmail(input.email);
  if (existing[0]) return existing[0].id;
  const created = await stripeRequest<StripeCustomer>(
    'POST',
    '/customers',
    { email: input.email, metadata: { pq_user_id: input.userId } },
    { idempotencyKey: `pq-referral-customer-${input.userId}` },
  );
  return created.id;
}

/**
 * Adds account credit: a NEGATIVE customer balance transaction, which Stripe applies to the
 * customer's next invoices (the monthly subscription).
 */
export async function createCustomerCredit(input: {
  customerId: string;
  creditCents: number;
  description: string;
  idempotencyKey: string;
  metadata?: Record<string, string>;
}): Promise<{ id: string }> {
  return stripeRequest<{ id: string }>(
    'POST',
    `/customers/${encodeURIComponent(input.customerId)}/balance_transactions`,
    {
      amount: -Math.abs(input.creditCents),
      currency: 'usd',
      description: input.description,
      metadata: input.metadata,
    },
    { idempotencyKey: input.idempotencyKey },
  );
}

/** True when Stripe refused because the platform has not (fully) enabled Connect. */
export function isConnectNotEnabledError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error instanceof StripeApiError ? error.stripeMessage : error.message;
  return /signed up for connect|sign up for connect|connect.{0,40}(not enabled|isn't enabled|is not enabled)|platform profile|stripe\.com\/docs\/connect|review the responsibilities of managing losses|connect is not/i.test(
    message,
  );
}
