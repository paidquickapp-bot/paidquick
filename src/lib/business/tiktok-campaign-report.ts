// @polsia:user-owned — private, first-party TikTok campaign aggregation.

import 'server-only';

import {
  type EventForReport,
  PRODUCT_EVENT_REPORT_DAYS,
  utcDateKey,
} from '@/lib/business/product-events-report';
import { reportEventIsExcluded } from '@/lib/business/report-exclusion-rules';
import { getReportExclusionContext } from '@/lib/business/report-exclusions';
import type { ProductEventName } from '@/lib/contracts/product-events';
import type { TikTokCampaignReport } from '@/lib/contracts/tiktok-campaign';
import { prisma } from '@/lib/db';

function isTikTokMetadata(metadata: unknown): boolean {
  if (typeof metadata !== 'object' || metadata === null || Array.isArray(metadata)) return false;
  const record = metadata as Record<string, unknown>;
  return record.source === 'tiktok' && record.attribution_verified === true;
}

function eventIdentity(event: EventForReport): string | null {
  if (event.visitorId) return `visitor:${event.visitorId}`;
  if (event.userId) return `user:${event.userId}`;
  if (event.dedupeKey) return `event:${event.dedupeKey}`;
  return null;
}

function countDistinct(events: readonly EventForReport[], eventName: ProductEventName): number {
  const identities = new Set<string>();
  for (const event of events) {
    if (event.eventName !== eventName || !isTikTokMetadata(event.metadata)) continue;
    const identity = eventIdentity(event);
    if (identity) identities.add(identity);
  }
  return identities.size;
}

export function buildTikTokCampaignReport(
  events: readonly EventForReport[],
  nowOrRange: Date | { start: string; end: string } = new Date(),
  rangeDays = PRODUCT_EVENT_REPORT_DAYS,
): TikTokCampaignReport {
  const explicitRange = nowOrRange instanceof Date ? null : nowOrRange;
  const to = explicitRange
    ? new Date(`${explicitRange.end}T00:00:00.000Z`)
    : new Date(`${utcDateKey(nowOrRange instanceof Date ? nowOrRange : new Date())}T00:00:00.000Z`);
  const from = explicitRange ? new Date(`${explicitRange.start}T00:00:00.000Z`) : new Date(to);
  if (!explicitRange) from.setUTCDate(from.getUTCDate() - (Math.max(1, rangeDays) - 1));
  const toExclusive = new Date(to);
  toExclusive.setUTCDate(toExclusive.getUTCDate() + 1);
  const inRange = events.filter(
    (event) =>
      !event.isTestTraffic &&
      !event.isBotTraffic &&
      event.occurredAt >= from &&
      event.occurredAt < toExclusive,
  );

  return {
    range: { from: utcDateKey(from), to: utcDateKey(to), timeZone: 'UTC' },
    visits: countDistinct(inRange, 'page_view'),
    signups: countDistinct(inRange, 'signup'),
    trialStarts: countDistinct(inRange, 'trial_started'),
    paidConversions: countDistinct(inRange, 'trial_converted'),
  };
}

export async function getTikTokCampaignReport(
  range: { start?: string; end?: string } = {},
  now = new Date(),
): Promise<TikTokCampaignReport> {
  const today = new Date(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`);
  const from = range.start ? new Date(`${range.start}T00:00:00.000Z`) : new Date(today);
  if (!range.start) from.setUTCDate(from.getUTCDate() - (PRODUCT_EVENT_REPORT_DAYS - 1));
  const to = range.end ? new Date(`${range.end}T00:00:00.000Z`) : today;
  const toExclusive = new Date(to);
  toExclusive.setUTCDate(toExclusive.getUTCDate() + 1);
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

  return buildTikTokCampaignReport(
    events
      .filter((event) => !reportEventIsExcluded(event, exclusions))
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
    { start: utcDateKey(from), end: utcDateKey(to) },
  );
}
