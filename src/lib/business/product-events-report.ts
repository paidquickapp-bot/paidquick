// @polsia:user-owned — pure UTC aggregation for Phase 0 product telemetry.

import {
  PRODUCT_EVENT_NAMES,
  type ProductEventCounts,
  type ProductEventName,
  type ProductEventReport,
  type ProductEventRequest,
  type ProductFunnelStep,
} from '@/lib/contracts/product-events';

export const PRODUCT_EVENT_REPORT_DAYS = 30;

export type EventForReport = {
  eventName: ProductEventName;
  visitorId: string | null;
  userId: string | null;
  dedupeKey?: string | null;
  metadata?: unknown;
  isTestTraffic?: boolean;
  isBotTraffic?: boolean;
  occurredAt: Date;
};

const LIFECYCLE_EVENTS = new Set<ProductEventName>([
  'signup',
  'trial_started',
  'trial_converted',
  'email_verified',
  'pro',
]);
type ReportEventName = Exclude<ProductEventName, 'visitor_seen'>;

function normalizeEventName(eventName: ProductEventName): ReportEventName {
  return eventName === 'visitor_seen' ? 'visitor_session_started' : eventName;
}

export function utcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function startOfUtcDay(date: Date): Date {
  return new Date(`${utcDateKey(date)}T00:00:00.000Z`);
}

function addUtcDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function emptyCounts(): ProductEventCounts {
  return {
    page_view: 0,
    visitor_session_started: 0,
    invoice_started: 0,
    preview: 0,
    email_entered: 0,
    email_verified: 0,
    invoice_created: 0,
    email_submitted: 0,
    pdf_delivered: 0,
    pdf_downloaded: 0,
    budget_saved: 0,
    signup: 0,
    trial_started: 0,
    trial_converted: 0,
    pro: 0,
    invoice_sent: 0,
    invoice_paid: 0,
    reminder_sent: 0,
  };
}

export function buildProductEventDedupeKey(
  input: ProductEventRequest,
  userId: string | undefined,
  occurredAt = new Date(),
): string | null {
  if (input.event === 'visitor_seen' && input.visitorId) {
    return `visitor_seen:${input.visitorId}:${utcDateKey(occurredAt)}`;
  }

  if (input.event === 'visitor_session_started' && input.visitorId && input.dedupeHint) {
    return `visitor_session_started:${input.visitorId}:${input.dedupeHint}`;
  }

  if ((input.event === 'email_submitted' || input.event === 'pdf_delivered') && input.dedupeHint) {
    return `${input.event}:${input.dedupeHint}`;
  }

  if (LIFECYCLE_EVENTS.has(input.event)) {
    return userId ? `${input.event}:${userId}` : null;
  }

  if (input.dedupeHint) {
    const identity = userId ?? input.visitorId;
    return identity ? `${input.event}:${identity}:${input.dedupeHint}` : null;
  }

  return null;
}

function funnelIdentity(event: EventForReport): string | null {
  if (event.visitorId) return `visitor:${event.visitorId}`;
  if (event.userId) return `user:${event.userId}`;

  for (const eventName of ['email_submitted', 'pdf_delivered'] as const) {
    const prefix = `${eventName}:`;
    if (event.eventName === eventName && event.dedupeKey?.startsWith(prefix)) {
      return `request:${event.dedupeKey.slice(prefix.length)}`;
    }
  }

  return null;
}

function buildFunnel(events: readonly EventForReport[]): ProductFunnelStep[] {
  const stages: readonly {
    stage: ProductFunnelStep['stage'];
    label: string;
    eventName: ProductEventName;
  }[] = [
    { stage: 'visit', label: 'Distinct visitors', eventName: 'page_view' },
    { stage: 'invoice_started', label: 'Invoice started', eventName: 'invoice_started' },
    { stage: 'preview', label: 'Preview', eventName: 'preview' },
    { stage: 'pdf_downloaded', label: 'PDF downloaded', eventName: 'pdf_downloaded' },
    { stage: 'email_entered', label: 'Email entered', eventName: 'email_entered' },
    { stage: 'email_verified', label: 'Email verified', eventName: 'email_verified' },
    { stage: 'pdf_delivered', label: 'PDF delivered', eventName: 'pdf_delivered' },
    { stage: 'signup', label: 'Signup', eventName: 'signup' },
    { stage: 'trial_started', label: 'Trial started', eventName: 'trial_started' },
    { stage: 'pro', label: 'Pro', eventName: 'pro' },
  ];

  return stages.map(({ stage, label, eventName }) => {
    const identities = new Set<string>();
    for (const event of events) {
      const isVisit = stage === 'visit' && event.eventName === 'page_view';
      if (!isVisit && event.eventName !== eventName) continue;
      const identity = funnelIdentity(event);
      if (identity) identities.add(identity);
    }
    return { stage, label, count: identities.size };
  });
}

/** Pure report builder, also used by focused unit tests. All dates are UTC. */
export function buildProductEventReport(
  events: readonly EventForReport[],
  nowOrRange: Date | { start: string; end: string } = new Date(),
  rangeDays = PRODUCT_EVENT_REPORT_DAYS,
): ProductEventReport {
  const explicitRange = nowOrRange instanceof Date ? null : nowOrRange;
  const to = explicitRange
    ? startOfUtcDay(new Date(`${explicitRange.end}T00:00:00.000Z`))
    : startOfUtcDay(nowOrRange instanceof Date ? nowOrRange : new Date());
  const from = explicitRange
    ? startOfUtcDay(new Date(`${explicitRange.start}T00:00:00.000Z`))
    : addUtcDays(to, -(Math.max(1, Math.floor(rangeDays)) - 1));
  const days = Math.max(1, Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1);
  const toExclusive = addUtcDays(to, 1);
  const countsByDay = new Map<string, ProductEventCounts>();

  for (let index = 0; index < days; index += 1) {
    countsByDay.set(utcDateKey(addUtcDays(from, index)), emptyCounts());
  }

  const inRange = events.filter(
    (event) =>
      !event.isTestTraffic &&
      !event.isBotTraffic &&
      event.occurredAt >= from &&
      event.occurredAt < toExclusive,
  );
  const normalizedInRange = inRange.map((event) => ({
    ...event,
    eventName: normalizeEventName(event.eventName),
  }));
  for (const event of normalizedInRange) {
    const eventName = event.eventName;
    if (!PRODUCT_EVENT_NAMES.includes(eventName)) continue;
    const counts = countsByDay.get(utcDateKey(event.occurredAt));
    if (counts) counts[eventName] += 1;
  }

  return {
    range: { from: utcDateKey(from), to: utcDateKey(to), timeZone: 'UTC' },
    daily: [...countsByDay].map(([date, counts]) => ({ date, counts })),
    funnel: buildFunnel(normalizedInRange),
  };
}
