// @polsia:user-owned — persistent fail-open browser telemetry outbox.

'use client';

import { apiFetch } from '@/lib/api-client';
import {
  PRODUCT_EVENT_BROWSER_NAMES,
  type ProductEventBrowserName,
  productEventAcceptedSchema,
  productEventRequestSchema,
} from '@/lib/contracts/product-events';

const VISITOR_ID_KEY = 'polsia_vid';
const SESSION_ID_KEY = 'polsia_sid';
const EVENT_QUEUE_KEY = 'polsia_product_event_outbox';
const QUEUED_EVENT_NAMES = new Set<string>([...PRODUCT_EVENT_BROWSER_NAMES, 'signup']);
const MAX_EVENTS_PER_FLUSH = 10;
let memorySessionId: string | undefined;
let memoryVisitorId: string | undefined;
let memoryOutbox: QueuedProductEvent[] = [];
let flushInProgress = false;
let retryTimer: number | undefined;
let retryTriggersInstalled = false;

type TrackedEvent = ProductEventBrowserName | 'signup';
type EventMetadata = Record<string, string | number | boolean>;

interface QueuedProductEvent {
  id: string;
  event: TrackedEvent;
  visitorId?: string;
  dedupeHint: string;
  metadata?: EventMetadata;
  attempts: number;
  retryAt: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isQueuedEvent(value: unknown): value is QueuedProductEvent {
  if (!isRecord(value)) return false;
  if (
    typeof value.id !== 'string' ||
    typeof value.event !== 'string' ||
    !QUEUED_EVENT_NAMES.has(value.event) ||
    typeof value.dedupeHint !== 'string' ||
    typeof value.attempts !== 'number' ||
    typeof value.retryAt !== 'number'
  ) {
    return false;
  }
  const request = productEventRequestSchema.safeParse({
    event: value.event,
    visitorId: value.visitorId,
    dedupeHint: value.dedupeHint,
    metadata: value.metadata,
  });
  return request.success;
}

function readOutbox(): QueuedProductEvent[] {
  if (typeof window === 'undefined') return memoryOutbox;
  try {
    const stored = window.localStorage.getItem(EVENT_QUEUE_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    const persisted = Array.isArray(parsed) ? parsed.filter(isQueuedEvent) : [];
    memoryOutbox = [
      ...persisted,
      ...memoryOutbox.filter((event) => !persisted.some((item) => item.id === event.id)),
    ];
  } catch {
    // Keep the in-memory copy available if storage is blocked or malformed.
  }
  return memoryOutbox;
}

function writeOutbox(events: QueuedProductEvent[]): void {
  memoryOutbox = events;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EVENT_QUEUE_KEY, JSON.stringify(events));
  } catch {
    // Persistent storage is best-effort in privacy-restricted browsers.
  }
}

function getVisitorId(): string | undefined {
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    const visitorId =
      existing && /^[A-Za-z0-9_-]{8,128}$/.test(existing) ? existing : crypto.randomUUID();
    if (!existing) window.localStorage.setItem(VISITOR_ID_KEY, visitorId);
    document.cookie = `${VISITOR_ID_KEY}=${visitorId}; Path=/; Max-Age=31536000; SameSite=Lax`;
    memoryVisitorId = visitorId;
    return visitorId;
  } catch {
    memoryVisitorId ??= crypto.randomUUID();
    return memoryVisitorId;
  }
}

export function getProductVisitorId(): string | undefined {
  return getVisitorId();
}

function pathDedupeValue(pathname: string): string {
  return pathname.replace(/[^A-Za-z0-9_.:-]/g, '_').slice(0, 64) || 'root';
}

function getSessionId(): string | undefined {
  try {
    const existing = window.sessionStorage.getItem(SESSION_ID_KEY);
    if (existing && /^[A-Za-z0-9_-]{8,128}$/.test(existing)) return existing;
    const next = crypto.randomUUID();
    window.sessionStorage.setItem(SESSION_ID_KEY, next);
    return next;
  } catch {
    if (memorySessionId) return memorySessionId;
    try {
      memorySessionId = crypto.randomUUID();
      return memorySessionId;
    } catch {
      return undefined;
    }
  }
}

function installRetryTriggers(): void {
  if (retryTriggersInstalled || typeof window === 'undefined') return;
  retryTriggersInstalled = true;
  window.addEventListener('online', () => void flushPendingProductEvents());
  window.addEventListener('focus', () => void flushPendingProductEvents());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void flushPendingProductEvents();
  });
}

function scheduleRetry(): void {
  if (typeof window === 'undefined') return;
  const nextRetry = readOutbox()
    .map((event) => event.retryAt)
    .filter((retryAt) => retryAt > Date.now())
    .sort((left, right) => left - right)[0];
  if (retryTimer !== undefined) window.clearTimeout(retryTimer);
  if (nextRetry === undefined) {
    retryTimer = undefined;
    return;
  }
  retryTimer = window.setTimeout(
    () => {
      retryTimer = undefined;
      void flushPendingProductEvents();
    },
    Math.max(250, nextRetry - Date.now()),
  );
}

function enqueueEvent(
  event: TrackedEvent,
  options: { dedupeHint?: string; metadata?: EventMetadata } = {},
): void {
  if (typeof window === 'undefined') return;
  installRetryTriggers();
  const visitorId = getVisitorId();
  const id = crypto.randomUUID();
  const dedupeHint = options.dedupeHint ?? `client:${id}`;
  const outbox = readOutbox();
  const duplicate = outbox.some(
    (item) =>
      item.event === event &&
      item.visitorId === visitorId &&
      options.dedupeHint !== undefined &&
      item.dedupeHint === dedupeHint,
  );
  if (!duplicate) {
    outbox.push({
      id,
      event,
      visitorId,
      dedupeHint,
      ...(options.metadata ? { metadata: options.metadata } : {}),
      attempts: 0,
      retryAt: 0,
    });
    writeOutbox(outbox);
  }
  void flushPendingProductEvents();
}

function requestBody(event: QueuedProductEvent) {
  return {
    event: event.event,
    ...(event.visitorId ? { visitorId: event.visitorId } : {}),
    dedupeHint: event.dedupeHint,
    ...(event.metadata ? { metadata: event.metadata } : {}),
  };
}

export async function flushPendingProductEvents(): Promise<void> {
  if (typeof window === 'undefined' || flushInProgress) return;
  flushInProgress = true;
  try {
    // Events queued while this flush was running (page_view right after visitor_session_started)
    // used to wait for a focus/visibility change, so a visitor who bounced was never counted.
    // Keep draining until nothing is due, capped so a failing endpoint cannot spin.
    const attempted = new Set<string>();
    for (let round = 0; round < 5; round += 1) {
      const due = readOutbox()
        .filter((event) => event.retryAt <= Date.now() && !attempted.has(event.id))
        .slice(0, MAX_EVENTS_PER_FLUSH);
      if (due.length === 0) break;
      for (const event of due) {
        attempted.add(event.id);
        try {
          await apiFetch('/api/product-events', {
            method: 'POST',
            body: JSON.stringify(requestBody(event)),
            schema: productEventAcceptedSchema,
          });
          writeOutbox(readOutbox().filter((item) => item.id !== event.id));
        } catch {
          const attempts = event.attempts + 1;
          const retryAt = Date.now() + Math.min(300_000, 1_000 * 2 ** Math.min(attempts - 1, 8));
          writeOutbox(
            readOutbox().map((item) =>
              item.id === event.id ? { ...item, attempts, retryAt } : item,
            ),
          );
        }
      }
    }
  } finally {
    flushInProgress = false;
    scheduleRetry();
  }
}

export function trackProductEvent(
  event: ProductEventBrowserName,
  options: { dedupeHint?: string; metadata?: EventMetadata } = {},
): Promise<void> {
  try {
    enqueueEvent(event, options);
    return flushPendingProductEvents();
  } catch {
    // Browser storage and telemetry must never interrupt the product action.
    return Promise.resolve();
  }
}

/** Queue a successful signup for delivery after the account's session is available. */
export function trackSignupEvent(): void {
  try {
    enqueueEvent('signup');
  } catch {
    // Signup completion must not depend on telemetry storage or delivery.
  }
}

export function trackVisitorSessionStarted(): void {
  const dedupeHint = getSessionId();
  void trackProductEvent('visitor_session_started', dedupeHint ? { dedupeHint } : {});
}

/** Host of an external referring site (tiktok.com, facebook.com…), never the full URL. */
function referrerHost(): string | undefined {
  try {
    if (!document.referrer) return undefined;
    const host = new URL(document.referrer).hostname.toLowerCase();
    if (!host || host === window.location.hostname.toLowerCase()) return undefined;
    return host.slice(0, 128);
  } catch {
    return undefined;
  }
}

export function trackPageView(): void {
  try {
    const url = new URL(window.location.href);
    const metadata: Record<string, string> = { landing_path: url.pathname.slice(0, 256) };
    const referrer = referrerHost();
    if (referrer) metadata.referrer = referrer;
    const sessionId = getSessionId();
    void trackProductEvent('page_view', {
      ...(sessionId ? { dedupeHint: `${sessionId}:${pathDedupeValue(url.pathname)}` } : {}),
      metadata,
    });
  } catch {
    // Page rendering and navigation must survive blocked browser APIs.
  }
}
