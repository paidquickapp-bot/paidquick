// @polsia:user-owned — pure aggregation for Phase 0 product telemetry (days in Eastern time).

import {
  addDaysToDateKey,
  easternDateKey,
  easternDayStart,
  REPORT_TIME_ZONE,
} from '@/lib/business/report-time-zone';
import {
  type MainFunnelStep,
  PRODUCT_EVENT_NAMES,
  type ProductEventCounts,
  type ProductEventName,
  type ProductEventReport,
  type ProductEventRequest,
  type ProductFunnelStep,
  type ProductPageReport,
  type SourceFunnelRow,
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
// Editor funnel steps count once per browser (or account) per UTC day, so a returning
// visitor who starts another invoice on a later day is counted again.
const DAILY_FUNNEL_EVENTS = new Set<ProductEventName>([
  'invoice_started',
  'preview',
  'email_entered',
]);
type ReportEventName = Exclude<ProductEventName, 'visitor_seen'>;

function normalizeEventName(eventName: ProductEventName): ReportEventName {
  return eventName === 'visitor_seen' ? 'visitor_session_started' : eventName;
}

/** 'UTC' is kept for old comparisons and tests; Admin uses Eastern time. */
export type ReportTimeZone = typeof REPORT_TIME_ZONE | 'UTC';

export function utcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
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
    download_blocked: 0,
    download_with_defaults: 0,
    pdf_generated: 0,
    signup_prompt_shown: 0,
    signup_prompt_clicked: 0,
    signup_prompt_dismissed: 0,
    sample_pdf_opened: 0,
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

  // Free-invoice email steps are keyed by the guest request so test emails can be excluded later.
  if (
    (input.event === 'email_submitted' ||
      input.event === 'email_verified' ||
      input.event === 'pdf_delivered') &&
    input.dedupeHint &&
    !userId
  ) {
    return `${input.event}:${input.dedupeHint}`;
  }

  if (LIFECYCLE_EVENTS.has(input.event)) {
    return userId ? `${input.event}:${userId}` : null;
  }

  if (input.dedupeHint) {
    const identity = userId ?? input.visitorId;
    if (!identity) return null;
    const key = `${input.event}:${identity}:${input.dedupeHint}`;
    return DAILY_FUNNEL_EVENTS.has(input.event) ? `${key}:${utcDateKey(occurredAt)}` : key;
  }

  return null;
}

function funnelIdentity(
  event: Pick<EventForReport, 'eventName' | 'visitorId' | 'userId' | 'dedupeKey'>,
): string | null {
  if (event.visitorId) return `visitor:${event.visitorId}`;
  if (event.userId) return `user:${event.userId}`;

  for (const eventName of ['email_submitted', 'email_verified', 'pdf_delivered'] as const) {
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
    { stage: 'preview', label: 'Saw invoice form', eventName: 'preview' },
    { stage: 'pdf_downloaded', label: 'PDF downloaded', eventName: 'pdf_downloaded' },
    { stage: 'email_entered', label: 'Email entered', eventName: 'email_entered' },
    { stage: 'email_verified', label: 'Invoice email verified', eventName: 'email_verified' },
    { stage: 'pdf_delivered', label: 'PDF delivered', eventName: 'pdf_delivered' },
    { stage: 'signup', label: 'Signup', eventName: 'signup' },
    { stage: 'account_verified', label: 'Account email verified', eventName: 'email_verified' },
    { stage: 'trial_started', label: 'Trial started', eventName: 'trial_started' },
    { stage: 'pro', label: 'Pro', eventName: 'pro' },
  ];

  return stages.map(({ stage, label, eventName }) => {
    const identities = new Set<string>();
    for (const event of events) {
      const isVisit =
        stage === 'visit' &&
        (event.eventName === 'page_view' || event.eventName === 'visitor_session_started');
      if (!isVisit && event.eventName !== eventName) continue;
      // email_verified splits by flow: free-invoice requests have no account, signups do.
      if (stage === 'email_verified' && event.userId) continue;
      if (stage === 'account_verified' && !event.userId) continue;
      const identity = funnelIdentity(event);
      if (identity) identities.add(identity);
    }
    return { stage, label, count: identities.size };
  });
}

/**
 * The main funnel: distinct people (visitor ID, account ID as fallback) who reached each step in
 * the range. QA, owner, report-excluded (spam) accounts and bots are removed before this runs.
 * "Paid" = a Pro purchase or a trial that converted.
 */
export function buildMainFunnel(events: readonly EventForReport[]): MainFunnelStep[] {
  const stages: readonly {
    stage: MainFunnelStep['stage'];
    label: string;
    matches: (eventName: ProductEventName) => boolean;
  }[] = [
    {
      stage: 'visit',
      label: 'Visit',
      matches: (name) => name === 'page_view' || name === 'visitor_session_started',
    },
    {
      stage: 'invoice_started',
      label: 'Invoice started',
      matches: (name) => name === 'invoice_started',
    },
    {
      stage: 'pdf_downloaded',
      label: 'PDF downloaded',
      matches: (name) => name === 'pdf_downloaded',
    },
    { stage: 'signup', label: 'Sign-up', matches: (name) => name === 'signup' },
    { stage: 'trial_started', label: 'Trial', matches: (name) => name === 'trial_started' },
    {
      stage: 'paid',
      label: 'Paid',
      matches: (name) => name === 'pro' || name === 'trial_converted',
    },
  ];
  return stages.map(({ stage, label, matches }) => {
    const identities = new Set<string>();
    for (const event of events) {
      if (!matches(event.eventName)) continue;
      const identity = funnelIdentity(event);
      if (identity) identities.add(identity);
    }
    return { stage, label, count: identities.size };
  });
}

const TOP_PAGES = 40;

function metadataRecord(metadata: unknown): Record<string, unknown> {
  return typeof metadata === 'object' && metadata !== null && !Array.isArray(metadata)
    ? (metadata as Record<string, unknown>)
    : {};
}

/** "/ES/Refiere/" → "/es/refiere"; referral links /r/<code> group as "/r/…". */
export function normalizeLandingPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;
  let path = value.split(/[?#]/)[0]?.toLowerCase().replace(/\/+$/, '') || '/';
  if (/^\/r\/[^/]+$/.test(path)) path = '/r/…';
  if (/^\/(?:i|invoice|invoices|estimate|e|portal)\/[a-z0-9_-]{16,}/.test(path)) {
    path = `${path.split('/').slice(0, 2).join('/')}/…`;
  }
  return path.slice(0, 120);
}

export function pageLanguage(path: string): 'en' | 'es' {
  return path === '/es' || path.startsWith('/es/') ? 'es' : 'en';
}

/** Older events stored the full referring URL; newer ones store just the host or app:<name>. */
function referrerHostOrApp(value: unknown): string {
  if (typeof value !== 'string') return '';
  const raw = value.trim().toLowerCase();
  if (!raw || raw.startsWith('app:')) return raw;
  try {
    return new URL(raw.includes('://') ? raw : `https://${raw}`).hostname.replace(/^www\./, '');
  } catch {
    return raw;
  }
}

/** A Google Ads click: auto-tagging ids (gclid, or gbraid/wbraid on iOS) or a paid utm tag. */
function isGoogleAdsVisit(record: Record<string, unknown>, utm: string): boolean {
  if (['gclid', 'gbraid', 'wbraid'].some((key) => typeof record[key] === 'string')) return true;
  if (/^(google[-_ ]?ads|adwords)$/.test(utm)) return true;
  const medium = typeof record.utm_medium === 'string' ? record.utm_medium.toLowerCase() : '';
  return /google/.test(utm) && /^(cpc|ppc|paid|paid[-_ ]?search|sem)$/.test(medium);
}

/**
 * Untagged visits from Google's search pages (www.google.com, google.co.uk, …). Gmail, Docs,
 * News/Discover and the Android Google app are "Google (other)". Search Console stays the
 * reference for organic clicks: an ad click that lost its gclid also lands here.
 */
function isGoogleSearchReferrer(referrer: string): boolean {
  return /^(www\.)?google\.[a-z.]{2,8}$/.test(referrer);
}

/** Where a visit came from, from the trusted campaign metadata on the page_view. */
export function trafficSource(metadata: unknown): string {
  const record = metadataRecord(metadata);
  const utm = typeof record.utm_source === 'string' ? record.utm_source.toLowerCase() : '';
  if (record.source === 'tiktok' || typeof record.ttclid === 'string' || utm.includes('tiktok')) {
    return 'TikTok';
  }
  if (
    record.source === 'meta' ||
    typeof record.fbclid === 'string' ||
    /^(?:fb|facebook|ig|instagram|meta)/.test(utm)
  ) {
    return 'Facebook / Instagram';
  }
  if (isGoogleAdsVisit(record, utm)) return 'Google Ads';
  if (/google/.test(utm)) return 'Google (other)';
  if (utm) return `Other (${utm.slice(0, 30)})`;
  // No click id or utm tag: fall back to the in-app browser marker or the referring site.
  const referrer = referrerHostOrApp(record.referrer);
  if (referrer === 'app:tiktok' || /(^|\.)tiktok\.com$/.test(referrer)) return 'TikTok (no ad tag)';
  if (
    referrer === 'app:facebook' ||
    referrer === 'app:instagram' ||
    /(^|\.)(facebook|instagram)\.com$|^(l|lm|m)\.facebook\.com$/.test(referrer)
  ) {
    return 'Facebook / Instagram (no ad tag)';
  }
  if (isGoogleSearchReferrer(referrer)) return 'Google organic search';
  if (/(^|\.)google\.|googlequicksearchbox/.test(referrer)) return 'Google (other)';
  if (/(^|\.)bing\.com$|(^|\.)duckduckgo\.com$|(^|\.)yahoo\./.test(referrer)) return 'Other search';
  if (referrer.startsWith('app:')) return `App (${referrer.slice(4, 30)})`;
  if (referrer === 'paidquickapp.com') return 'Direct / unknown';
  if (referrer) return `Website (${referrer.slice(0, 40)})`;
  return 'Direct / unknown';
}

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'] as const;
const SOURCE_FUNNEL_ROWS = 60;

function utmValue(record: Record<string, unknown>, key: (typeof UTM_KEYS)[number]): string {
  const value = record[key];
  return typeof value === 'string' ? value.trim().toLowerCase().slice(0, 64) : '';
}

/** One person's first known source: the trafficSource label plus the utm tags it came with. */
export type FirstTouch = {
  source: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
};

const DIRECT_TOUCH: FirstTouch = {
  source: 'Direct / unknown',
  utmSource: '',
  utmMedium: '',
  utmCampaign: '',
};

export function firstTouchFromMetadata(metadata: unknown): FirstTouch {
  const record = metadataRecord(metadata);
  return {
    source: trafficSource(record),
    utmSource: utmValue(record, 'utm_source'),
    utmMedium: utmValue(record, 'utm_medium'),
    utmCampaign: utmValue(record, 'utm_campaign'),
  };
}

type AttributableEvent = Pick<
  EventForReport,
  'eventName' | 'visitorId' | 'userId' | 'dedupeKey' | 'metadata' | 'occurredAt'
>;

/**
 * Accounts and browsers are one person when any event carries both ids, so a server-side
 * trial_started (account only) joins the visitor who signed up in that browser.
 */
function personResolver(events: readonly AttributableEvent[]) {
  const visitorByUser = new Map<string, string>();
  for (const event of [...events].sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime())) {
    if (event.userId && event.visitorId && !visitorByUser.has(event.userId)) {
      visitorByUser.set(event.userId, event.visitorId);
    }
  }
  return (event: AttributableEvent): string | null => {
    if (event.visitorId) return `visitor:${event.visitorId}`;
    if (event.userId) {
      const visitor = visitorByUser.get(event.userId);
      return visitor ? `visitor:${visitor}` : `user:${event.userId}`;
    }
    return funnelIdentity(event);
  };
}

/**
 * First touch per person: the earliest event (in time order) whose source is known, i.e. not
 * "Direct / unknown". The attribution cookie keeps the first campaign tags (a paid ad click
 * replaces an earlier organic visit), so tagged people keep their tags on later events too.
 * People with no known source on any event are "Direct / unknown".
 */
export function firstTouchByPerson(events: readonly AttributableEvent[]): {
  personOf: (event: AttributableEvent) => string | null;
  touches: Map<string, FirstTouch>;
} {
  const personOf = personResolver(events);
  const touches = new Map<string, FirstTouch>();
  const sorted = [...events].sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
  for (const event of sorted) {
    const person = personOf(event);
    if (!person) continue;
    const current = touches.get(person);
    if (current && current.source !== DIRECT_TOUCH.source) continue;
    const touch = firstTouchFromMetadata(event.metadata);
    if (touch.source !== DIRECT_TOUCH.source) touches.set(person, touch);
    else if (!current) touches.set(person, DIRECT_TOUCH);
  }
  return { personOf, touches };
}

/**
 * Funnel by first-touch source and utm tags: distinct people who visited, started an invoice,
 * downloaded a PDF, signed up and started a trial. Each person counts in one row only, unlike
 * "Where visitors came from" (which classifies every session on its own).
 */
export function buildSourceFunnel(events: readonly EventForReport[]): SourceFunnelRow[] {
  const { personOf, touches } = firstTouchByPerson(events);
  type Row = FirstTouch & {
    visitors: Set<string>;
    invoiceStarted: Set<string>;
    pdfDownloaded: Set<string>;
    signups: Set<string>;
    trials: Set<string>;
  };
  const rows = new Map<string, Row>();
  const step = (name: ProductEventName): keyof Row | null => {
    if (name === 'page_view' || name === 'visitor_session_started') return 'visitors';
    if (name === 'invoice_started') return 'invoiceStarted';
    if (name === 'pdf_downloaded') return 'pdfDownloaded';
    if (name === 'signup') return 'signups';
    if (name === 'trial_started') return 'trials';
    return null;
  };
  for (const event of events) {
    const key = step(event.eventName);
    if (!key) continue;
    const person = personOf(event);
    if (!person) continue;
    const touch = touches.get(person) ?? DIRECT_TOUCH;
    const rowKey = [touch.source, touch.utmSource, touch.utmMedium, touch.utmCampaign].join('|');
    const row = rows.get(rowKey) ?? {
      ...touch,
      visitors: new Set<string>(),
      invoiceStarted: new Set<string>(),
      pdfDownloaded: new Set<string>(),
      signups: new Set<string>(),
      trials: new Set<string>(),
    };
    (row[key] as Set<string>).add(person);
    rows.set(rowKey, row);
  }
  return [...rows.values()]
    .map((row) => ({
      source: row.source,
      utmSource: row.utmSource || null,
      utmMedium: row.utmMedium || null,
      utmCampaign: row.utmCampaign || null,
      visitors: row.visitors.size,
      invoiceStarted: row.invoiceStarted.size,
      pdfDownloaded: row.pdfDownloaded.size,
      signups: row.signups.size,
      trials: row.trials.size,
    }))
    .sort(
      (a, b) =>
        b.signups - a.signups ||
        b.pdfDownloaded - a.pdfDownloaded ||
        b.visitors - a.visitors ||
        a.source.localeCompare(b.source) ||
        (a.utmCampaign ?? '').localeCompare(b.utmCampaign ?? ''),
    )
    .slice(0, SOURCE_FUNNEL_ROWS);
}

function buildPageReport(events: readonly EventForReport[]): ProductPageReport {
  type Bucket = { views: number; visitors: Set<string> };
  const bucket = (): Bucket => ({ views: 0, visitors: new Set() });
  const languages = { en: bucket(), es: bucket() };
  const pages = new Map<string, Bucket>();
  const sources = new Map<string, { all: Bucket; es: Bucket }>();

  for (const event of events) {
    // Session starts carry the same trusted campaign/app metadata, so a visitor whose page_view
    // never arrived (older browsers bounced before it was sent) still counts toward its source.
    if (event.eventName === 'visitor_session_started') {
      const identity = funnelIdentity(event);
      if (!identity) continue;
      const sourceName = trafficSource(event.metadata);
      const source = sources.get(sourceName) ?? { all: bucket(), es: bucket() };
      source.all.visitors.add(identity);
      sources.set(sourceName, source);
      continue;
    }
    if (event.eventName !== 'page_view') continue;
    const path = normalizeLandingPath(metadataRecord(event.metadata).landing_path);
    if (!path) continue;
    const identity = funnelIdentity(event) ?? `event:${event.occurredAt.getTime()}`;
    const language = pageLanguage(path);
    const add = (target: Bucket) => {
      target.views += 1;
      target.visitors.add(identity);
    };
    add(languages[language]);
    const page = pages.get(path) ?? bucket();
    add(page);
    pages.set(path, page);
    const sourceName = trafficSource(event.metadata);
    const source = sources.get(sourceName) ?? { all: bucket(), es: bucket() };
    add(source.all);
    if (language === 'es') add(source.es);
    sources.set(sourceName, source);
  }

  const stat = (target: Bucket) => ({ views: target.views, visitors: target.visitors.size });
  return {
    languages: { en: stat(languages.en), es: stat(languages.es) },
    top: [...pages]
      .map(([path, target]) => ({ path, language: pageLanguage(path), ...stat(target) }))
      .sort((a, b) => b.visitors - a.visitors || b.views - a.views || a.path.localeCompare(b.path))
      .slice(0, TOP_PAGES),
    sources: [...sources]
      .map(([source, target]) => ({
        source,
        ...stat(target.all),
        spanishViews: target.es.views,
        spanishVisitors: target.es.visitors.size,
      }))
      .sort((a, b) => b.visitors - a.visitors || a.source.localeCompare(b.source)),
  };
}

/**
 * Pure report builder, also used by focused unit tests. Day buckets and the date range are Eastern
 * time (America/New_York), matching PaidQuick's ET reporting window.
 */
export function buildProductEventReport(
  events: readonly EventForReport[],
  nowOrRange: Date | { start: string; end: string } = new Date(),
  rangeDays = PRODUCT_EVENT_REPORT_DAYS,
  timeZone: ReportTimeZone = REPORT_TIME_ZONE,
): ProductEventReport {
  const dateKey = timeZone === 'UTC' ? utcDateKey : easternDateKey;
  const dayStart =
    timeZone === 'UTC' ? (key: string) => new Date(`${key}T00:00:00.000Z`) : easternDayStart;
  const explicitRange = nowOrRange instanceof Date ? null : nowOrRange;
  const toKey = explicitRange
    ? explicitRange.end
    : dateKey(nowOrRange instanceof Date ? nowOrRange : new Date());
  const fromKey = explicitRange
    ? explicitRange.start
    : addDaysToDateKey(toKey, -(Math.max(1, Math.floor(rangeDays)) - 1));
  const from = dayStart(fromKey);
  const toExclusive = dayStart(addDaysToDateKey(toKey, 1));
  const countsByDay = new Map<string, ProductEventCounts>();

  for (let key = fromKey; key <= toKey; key = addDaysToDateKey(key, 1)) {
    countsByDay.set(key, emptyCounts());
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
    const counts = countsByDay.get(dateKey(event.occurredAt));
    if (counts) counts[eventName] += 1;
  }

  return {
    range: { from: fromKey, to: toKey, timeZone },
    daily: [...countsByDay].map(([date, counts]) => ({ date, counts })),
    funnel: buildFunnel(normalizedInRange),
    mainFunnel: buildMainFunnel(normalizedInRange),
    pages: buildPageReport(normalizedInRange),
    sourceFunnel: buildSourceFunnel(normalizedInRange),
    blockedReasons: buildBlockedReasons(normalizedInRange),
  };
}

/** Counts each reason code on download_blocked events ("client,price" counts once for each). */
export function buildBlockedReasons(
  events: readonly { eventName: string; metadata?: unknown }[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const event of events) {
    if (event.eventName !== 'download_blocked') continue;
    const reason = metadataRecord(event.metadata).reason;
    const codes = typeof reason === 'string' && reason.trim() ? reason.split(',') : ['unknown'];
    for (const raw of codes) {
      const code =
        raw
          .trim()
          .replace(/[^a-z_]/g, '')
          .slice(0, 32) || 'unknown';
      counts[code] = (counts[code] ?? 0) + 1;
    }
  }
  return counts;
}
