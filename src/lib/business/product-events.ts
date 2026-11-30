// @polsia:user-owned — server-only Phase 0 event persistence and reporting.

import 'server-only';

import { Prisma, type ProductEventName as PrismaProductEventName } from '@prisma/client';
import { withTransientDatabaseRetry } from '@/lib/business/api-reliability';
import {
  attributionFromCookieHeader,
  type CampaignAttribution,
  campaignAttributionMetadata,
  verifiedCampaignAttribution,
} from '@/lib/business/campaign-attribution';
import {
  buildProductEventDedupeKey,
  buildProductEventReport,
  PRODUCT_EVENT_REPORT_DAYS,
} from '@/lib/business/product-events-report';
import { reportEventIsExcluded } from '@/lib/business/report-exclusion-rules';
import { getReportExclusionContext } from '@/lib/business/report-exclusions';
import { addDaysToDateKey, easternDateKey, easternDayStart } from '@/lib/business/report-time-zone';
import {
  type ProductEventName,
  type ProductEventReport,
  type ProductEventRequest,
  productEventRequestSchema,
} from '@/lib/contracts/product-events';
import { prisma } from '@/lib/db';
export const MAX_PRODUCT_EVENT_PAYLOAD_LENGTH = 4096;

const BOT_USER_AGENT =
  /bot|crawler|spider|headless|phantom|selenium|slurp|bingpreview|facebookexternalhit|lighthouse|pagespeed|curl|wget/i;

export function isLikelyBotUserAgent(userAgent: string | null | undefined): boolean {
  return Boolean(userAgent && BOT_USER_AGENT.test(userAgent));
}

export function getVisitorIdFromHeaders(headers: Headers | undefined): string | undefined {
  const cookie = headers?.get('cookie') ?? '';
  const value = cookie.match(/(?:^|;\s*)polsia_vid=([^;]+)/)?.[1];
  return value && /^[A-Za-z0-9_-]{8,128}$/.test(value) ? value : undefined;
}

export function getCampaignAttributionFromHeaders(
  headers: Headers | undefined,
): CampaignAttribution | undefined {
  return attributionFromCookieHeader(headers?.get('cookie') ?? '');
}

function verifiedAttributionMetadata(
  metadata: unknown,
): Record<string, string | boolean> | undefined {
  if (typeof metadata !== 'object' || metadata === null || Array.isArray(metadata))
    return undefined;
  const record = metadata as Record<string, unknown>;
  const source = record.source;
  const method = record.attribution_method;
  const values: Record<string, string | boolean> = {};
  for (const key of [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
    'ttclid',
    'fbclid',
    'gclid',
    'gbraid',
    'wbraid',
  ]) {
    if (typeof record[key] === 'string') values[key] = record[key] as string;
  }
  if (
    record.attribution_verified !== true ||
    (source !== 'tiktok' && source !== 'meta') ||
    (method !== 'utm_source' && method !== 'ttclid' && method !== 'fbclid')
  ) {
    return Object.keys(values).length > 0 ? values : undefined;
  }
  return {
    source,
    attribution_verified: true,
    attribution_method: method,
    ...values,
  };
}

async function inheritedCampaignMetadata(
  userId: string,
): Promise<Record<string, string | boolean> | undefined> {
  const events = await prisma.productEvent.findMany({
    where: { userId, eventName: { in: ['signup', 'trial_started'] } },
    orderBy: { occurredAt: 'asc' },
    select: { metadata: true },
  });
  for (const event of events) {
    const attribution = verifiedAttributionMetadata(event.metadata);
    if (attribution) return attribution;
  }
  return undefined;
}

async function isTestAccount(userId: string | undefined): Promise<boolean> {
  if (!userId) return false;
  const marker = await prisma.qaUserAccount.findUnique({ where: { userId }, select: { id: true } });
  return Boolean(marker);
}

/** Records the first trusted observation of a user's Pro lifecycle state. */
export async function recordProLifecycleEvent(
  userId: string,
  status: { active: boolean; status?: string },
  visitorId?: string,
  userAgent?: string | null,
  campaignAttribution?: CampaignAttribution,
): Promise<void> {
  if (!status.active) return;

  try {
    const currentAttribution = campaignAttributionMetadata(campaignAttribution);
    const attribution = verifiedCampaignAttribution(campaignAttribution)
      ? currentAttribution
      : await inheritedCampaignMetadata(userId);
    if (status.status === 'trialing') {
      await recordProductEvent(
        {
          event: 'trial_started',
          metadata: { status: 'trialing', ...attribution },
        },
        userId,
        { visitorId, userAgent },
      );
      return;
    }

    if (status.status !== 'active') return;

    const trialStarted = await prisma.productEvent.findFirst({
      where: { eventName: 'trial_started', userId },
      select: { id: true },
    });
    if (!trialStarted) return;

    await prisma.proTrial.updateMany({
      where: { userId, convertedAt: null },
      data: { convertedAt: new Date() },
    });

    const metadata = { status: 'active', ...attribution };
    await recordProductEvent({ event: 'trial_converted', metadata }, userId, {
      visitorId,
      userAgent,
    });
    await recordProductEvent({ event: 'pro', metadata }, userId, { visitorId, userAgent });
  } catch {
    // Billing access and checkout verification must not depend on telemetry.
  }
}

function validateRequest(input: ProductEventRequest): ProductEventRequest {
  const parsed = productEventRequestSchema.parse(input);
  if (JSON.stringify(parsed).length > MAX_PRODUCT_EVENT_PAYLOAD_LENGTH) {
    throw new Error('Product event payload is too large');
  }
  return parsed;
}

/**
 * Records a validated event. `userId` is supplied only by a trusted route or
 * server workflow; browser input never controls it.
 */
export async function recordProductEvent(
  input: ProductEventRequest,
  userId?: string,
  context: { visitorId?: string; userAgent?: string | null; qaGuest?: boolean } = {},
): Promise<{ created: boolean }> {
  const event = validateRequest(input);
  const visitorId = input.visitorId ?? context.visitorId;
  if (
    (event.event === 'signup' ||
      event.event === 'trial_started' ||
      event.event === 'trial_converted' ||
      event.event === 'pro') &&
    !userId
  ) {
    throw new Error(`${event.event} requires a trusted user id`);
  }
  const dedupeKey = buildProductEventDedupeKey({ ...event, visitorId }, userId);
  const occurredAt = new Date();
  const botTraffic = isLikelyBotUserAgent(context.userAgent);

  return withTransientDatabaseRetry(async () => {
    // A signed-out browser marked as our QA (pq_qa cookie) counts as test traffic too.
    const testTraffic = context.qaGuest === true || (await isTestAccount(userId));
    try {
      const result = await prisma.productEvent.createMany({
        data: {
          eventName: event.event as PrismaProductEventName,
          visitorId,
          userId,
          dedupeKey,
          metadata: event.metadata as Prisma.InputJsonValue | undefined,
          isTestTraffic: testTraffic,
          isBotTraffic: botTraffic,
          occurredAt,
        },
        skipDuplicates: true,
      });
      return { created: result.count > 0 };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return { created: false };
      }
      throw error;
    }
  });
}

/** Records a completed invoice creation without making invoice creation depend on telemetry. */
export async function recordInvoiceCreatedEvent(
  userId: string | undefined,
  invoiceId?: string,
): Promise<void> {
  try {
    await recordProductEvent(
      {
        event: 'invoice_created',
        ...(invoiceId ? { dedupeHint: invoiceId } : {}),
      },
      userId,
    );
  } catch {
    // Invoice creation must remain successful when telemetry is unavailable.
  }
}

/** Records an accepted invoice-PDF email submission using the request identity. */
export async function recordInvoiceEmailSubmittedEvent(
  requestId: string,
  visitorId?: string,
): Promise<void> {
  try {
    await recordProductEvent({
      event: 'email_submitted',
      dedupeHint: requestId,
      ...(visitorId ? { visitorId } : {}),
    });
  } catch {
    // Email submission must remain successful when telemetry is unavailable.
  }
}

export async function recordInvoiceEmailVerifiedEvent(
  requestId: string,
  visitorId?: string,
): Promise<void> {
  try {
    await recordProductEvent({
      event: 'email_verified',
      dedupeHint: requestId,
      ...(visitorId ? { visitorId } : {}),
    });
  } catch {
    // Email verification must remain successful when telemetry is unavailable.
  }
}

/** Records PDF delivery only after the email provider accepts the message. */
export async function recordInvoicePdfDeliveredEvent(
  requestId: string,
  visitorId?: string,
): Promise<void> {
  try {
    await recordProductEvent({
      event: 'pdf_delivered',
      dedupeHint: requestId,
      ...(visitorId ? { visitorId } : {}),
    });
  } catch {
    // PDF delivery must remain successful when telemetry is unavailable.
  }
}

/**
 * Records a completed invoice payment without making payment fulfillment depend
 * on telemetry. The account is the existing invoice owner; client contact data
 * is intentionally excluded from product-event identity and metadata.
 */
export async function recordInvoicePaidEvent(
  userId: string,
  paymentId: string,
  invoiceId?: string,
): Promise<void> {
  try {
    await recordProductEvent(
      {
        event: 'invoice_paid',
        dedupeHint: paymentId,
        ...(invoiceId ? { metadata: { invoice_id: invoiceId, account_id: userId } } : {}),
      },
      userId,
    );
  } catch {
    // Payment fulfillment must remain successful when telemetry is unavailable.
  }
}

export async function getProductEventReport(
  range: { start?: string; end?: string } = {},
  now = new Date(),
): Promise<ProductEventReport> {
  // Days are Eastern time (PaidQuick's reporting window), so "today" flips at ET midnight.
  const toKey = range.end ?? easternDateKey(now);
  const fromKey = range.start ?? addDaysToDateKey(toKey, -(PRODUCT_EVENT_REPORT_DAYS - 1));
  const from = easternDayStart(fromKey);
  const toExclusive = easternDayStart(addDaysToDateKey(toKey, 1));
  const [events, exclusions] = await Promise.all([
    prisma.productEvent.findMany({
      where: { occurredAt: { gte: from, lt: toExclusive } },
      select: {
        eventName: true,
        visitorId: true,
        userId: true,
        dedupeKey: true,
        metadata: true,
        isTestTraffic: true,
        isBotTraffic: true,
        occurredAt: true,
      },
    }),
    getReportExclusionContext(),
  ]);

  // A visitor with any test-traffic event (QA account or pq_qa browser) is QA for the whole
  // range, so server-side events from that browser (pdf_generated, previews) are left out too.
  const qaVisitorIds = new Set(
    events.flatMap((event) => (event.isTestTraffic && event.visitorId ? [event.visitorId] : [])),
  );

  return buildProductEventReport(
    events
      .filter(
        (event) =>
          !reportEventIsExcluded(event, exclusions) &&
          !(event.visitorId && qaVisitorIds.has(event.visitorId)),
      )
      .map((event) => ({
        eventName: event.eventName as ProductEventName,
        visitorId: event.visitorId,
        userId: event.userId,
        dedupeKey: event.dedupeKey,
        metadata: event.metadata,
        isTestTraffic: event.isTestTraffic,
        isBotTraffic: event.isBotTraffic,
        occurredAt: event.occurredAt,
      })),
    { start: fromKey, end: toKey },
  );
}
