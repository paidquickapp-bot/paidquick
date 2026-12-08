// @polsia:user-owned — Phase 0 event contract and report coverage.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const productEvent = vi.hoisted(() => ({
  createMany: vi.fn(),
  findFirst: vi.fn(),
  findMany: vi.fn(),
}));
const qaUserAccount = vi.hoisted(() => ({ findUnique: vi.fn() }));

vi.mock('server-only', () => ({}));
// A confirmed paid status also marks the trial converted.
const proTrial = vi.hoisted(() => ({ updateMany: vi.fn(async () => ({ count: 1 })) }));
vi.mock('@/lib/db', () => ({ prisma: { productEvent, qaUserAccount, proTrial } }));

import {
  recordInvoiceCreatedEvent,
  recordInvoiceEmailSubmittedEvent,
  recordInvoicePaidEvent,
  recordInvoicePdfDeliveredEvent,
  recordProductEvent,
  recordProLifecycleEvent,
} from '@/lib/business/product-events';
import {
  buildProductEventDedupeKey,
  buildProductEventReport,
  PRODUCT_EVENT_REPORT_DAYS,
} from '@/lib/business/product-events-report';
import {
  PRODUCT_EVENT_BROWSER_NAMES,
  productEventAcceptedSchema,
  productEventBrowserRequestSchema,
  productEventReportSchema,
  productEventRequestSchema,
} from '@/lib/contracts/product-events';

const now = new Date('2026-10-06T15:30:00.000Z');

describe('PaidQuick product events', () => {
  beforeEach(() => {
    productEvent.createMany.mockReset();
    productEvent.findFirst.mockReset();
    productEvent.findMany.mockReset();
    qaUserAccount.findUnique.mockReset();
    productEvent.createMany.mockResolvedValue({ count: 1 });
    productEvent.findFirst.mockResolvedValue(null);
    productEvent.findMany.mockResolvedValue([]);
    qaUserAccount.findUnique.mockResolvedValue(null);
  });

  it('records a trial start from an authenticated trialing status', async () => {
    await recordProLifecycleEvent('user-1', { active: true, status: 'trialing' });

    expect(productEvent.findFirst).not.toHaveBeenCalled();
    expect(productEvent.createMany).toHaveBeenCalledWith({
      data: expect.objectContaining({
        eventName: 'trial_started',
        visitorId: undefined,
        userId: 'user-1',
        dedupeKey: 'trial_started:user-1',
        metadata: { status: 'trialing' },
        occurredAt: expect.any(Date),
      }),
      skipDuplicates: true,
    });
  });

  it('carries verified signup attribution into a later trial event', async () => {
    productEvent.findMany.mockResolvedValue([
      {
        metadata: {
          source: 'tiktok',
          attribution_verified: true,
          attribution_method: 'ttclid',
        },
      },
    ]);

    await recordProLifecycleEvent('user-1', { active: true, status: 'trialing' });

    expect(productEvent.createMany).toHaveBeenCalledWith({
      data: expect.objectContaining({
        eventName: 'trial_started',
        metadata: {
          status: 'trialing',
          source: 'tiktok',
          attribution_verified: true,
          attribution_method: 'ttclid',
        },
      }),
      skipDuplicates: true,
    });
  });

  it('does not record a trial start until billing confirms an active trial', async () => {
    await recordProLifecycleEvent('user-1', { active: false, status: 'trialing' });

    expect(productEvent.findFirst).not.toHaveBeenCalled();
    expect(productEvent.createMany).not.toHaveBeenCalled();
  });

  it("records conversion only after finding the same user's trial start", async () => {
    productEvent.findFirst.mockResolvedValue({ id: 'trial-event-1' });

    await recordProLifecycleEvent('user-1', { active: true, status: 'active' });

    expect(productEvent.findFirst).toHaveBeenCalledWith({
      where: { eventName: 'trial_started', userId: 'user-1' },
      select: { id: true },
    });
    expect(productEvent.createMany).toHaveBeenCalledWith({
      data: expect.objectContaining({
        eventName: 'trial_converted',
        visitorId: undefined,
        userId: 'user-1',
        dedupeKey: 'trial_converted:user-1',
        metadata: { status: 'active' },
        occurredAt: expect.any(Date),
      }),
      skipDuplicates: true,
    });
  });

  it('does not record conversion for an active status without trial evidence', async () => {
    await recordProLifecycleEvent('user-1', { active: true, status: 'active' });

    expect(productEvent.findFirst).toHaveBeenCalledOnce();
    expect(productEvent.createMany).not.toHaveBeenCalled();
  });

  it.each([
    'past_due',
    'unpaid',
    'canceled',
    'incomplete',
    'incomplete_expired',
    'paused',
    'not_found',
  ])('does not record conversion for the non-paid %s status', async (status) => {
    productEvent.findFirst.mockResolvedValue({ id: 'trial-event-1' });

    await recordProLifecycleEvent('user-1', { active: false, status });

    expect(productEvent.findFirst).not.toHaveBeenCalled();
    expect(productEvent.createMany).not.toHaveBeenCalled();
  });

  it('keeps repeated active confirmations on the existing dedupe key', async () => {
    productEvent.findFirst.mockResolvedValue({ id: 'trial-event-1' });
    productEvent.createMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce({ count: 0 });

    await recordProLifecycleEvent('user-1', { active: true, status: 'active' });
    await recordProLifecycleEvent('user-1', { active: true, status: 'active' });

    expect(productEvent.createMany).toHaveBeenCalledTimes(4);
    const firstCall = productEvent.createMany.mock.calls[0]?.[0];
    const secondCall = productEvent.createMany.mock.calls[1]?.[0];
    const thirdCall = productEvent.createMany.mock.calls[2]?.[0];
    const fourthCall = productEvent.createMany.mock.calls[3]?.[0];
    expect(firstCall).toMatchObject({
      data: expect.objectContaining({ dedupeKey: 'trial_converted:user-1' }),
      skipDuplicates: true,
    });
    expect(secondCall).toMatchObject({
      data: expect.objectContaining({ dedupeKey: 'pro:user-1' }),
      skipDuplicates: true,
    });
    expect(thirdCall).toMatchObject({
      data: expect.objectContaining({ dedupeKey: 'trial_converted:user-1' }),
      skipDuplicates: true,
    });
    expect(fourthCall).toMatchObject({
      data: expect.objectContaining({ dedupeKey: 'pro:user-1' }),
      skipDuplicates: true,
    });
    expect(firstCall.data.occurredAt).toBeInstanceOf(Date);
    expect(secondCall.data.occurredAt).toBeInstanceOf(Date);
  });

  it('records invoice payment milestones with server timing and invoice/account context', async () => {
    const before = new Date();
    await recordInvoicePaidEvent('user-1', 'payment-123', 'invoice-123');
    productEvent.createMany.mockResolvedValueOnce({ count: 0 });
    await recordInvoicePaidEvent('user-1', 'payment-123', 'invoice-123');

    expect(productEvent.createMany).toHaveBeenCalledTimes(2);
    expect(productEvent.createMany.mock.calls[0]?.[0]).toEqual({
      data: expect.objectContaining({
        eventName: 'invoice_paid',
        visitorId: undefined,
        userId: 'user-1',
        dedupeKey: 'invoice_paid:user-1:payment-123',
        metadata: { invoice_id: 'invoice-123', account_id: 'user-1' },
        occurredAt: expect.any(Date),
      }),
      skipDuplicates: true,
    });
    expect(
      productEvent.createMany.mock.calls[0]?.[0].data.occurredAt.getTime(),
    ).toBeGreaterThanOrEqual(before.getTime());
    expect(productEvent.createMany.mock.calls[1]?.[0]).toEqual(
      expect.objectContaining({
        data: expect.objectContaining({
          eventName: 'invoice_paid',
          visitorId: undefined,
          userId: 'user-1',
          dedupeKey: 'invoice_paid:user-1:payment-123',
          metadata: { invoice_id: 'invoice-123', account_id: 'user-1' },
          occurredAt: expect.any(Date),
        }),
        skipDuplicates: true,
      }),
    );
  });

  it('fails open when invoice payment telemetry cannot be written', async () => {
    productEvent.createMany.mockRejectedValueOnce(new Error('write failed'));

    await expect(
      recordInvoicePaidEvent('user-1', 'payment-123', 'invoice-123'),
    ).resolves.toBeUndefined();
  });

  it('persists budget saves with an explicit timestamp and authenticated identity', async () => {
    const before = new Date();

    const { recordProductEvent } = await import('@/lib/business/product-events');
    await recordProductEvent({ event: 'budget_saved' }, 'user-1');

    const data = productEvent.createMany.mock.calls[0]?.[0].data;
    expect(data.eventName).toBe('budget_saved');
    expect(data.userId).toBe('user-1');
    expect(data.occurredAt).toBeInstanceOf(Date);
    expect(data.occurredAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
  });

  it('persists anonymous budget saves without an account identity', async () => {
    const { recordProductEvent } = await import('@/lib/business/product-events');
    await recordProductEvent({ event: 'budget_saved' });

    const data = productEvent.createMany.mock.calls[0]?.[0].data;
    expect(data.eventName).toBe('budget_saved');
    expect(data.userId).toBeUndefined();
    expect(data.occurredAt).toBeInstanceOf(Date);
  });

  it('classifies QA-marked accounts and bot user agents without storing email data', async () => {
    qaUserAccount.findUnique.mockResolvedValue({ id: 'qa-marker' });

    await recordProductEvent(
      { event: 'page_view', visitorId: 'visitor_test', metadata: { landing_path: '/' } },
      'user-test',
      { userAgent: 'Mozilla/5.0 (compatible; ExampleBot/1.0)' },
    );

    expect(productEvent.createMany).toHaveBeenCalledWith({
      data: expect.objectContaining({
        eventName: 'page_view',
        visitorId: 'visitor_test',
        userId: 'user-test',
        isTestTraffic: true,
        isBotTraffic: true,
        metadata: { landing_path: '/' },
      }),
      skipDuplicates: true,
    });
    expect(productEvent.createMany.mock.calls[0]?.[0].data).not.toHaveProperty('email');
  });

  it('persists authenticated invoice creation with a server timestamp and account identity', async () => {
    const before = new Date();

    await recordInvoiceCreatedEvent('user-1', 'invoice-123');

    const data = productEvent.createMany.mock.calls[0]?.[0].data;
    expect(data).toMatchObject({
      eventName: 'invoice_created',
      userId: 'user-1',
      dedupeKey: 'invoice_created:user-1:invoice-123',
      visitorId: undefined,
      metadata: undefined,
    });
    expect(data.occurredAt).toBeInstanceOf(Date);
    expect(data.occurredAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
  });

  it('persists signup with the ProductEvent name, timestamp, identity, and account dedupe key', async () => {
    const before = new Date();

    const { recordProductEvent } = await import('@/lib/business/product-events');
    await recordProductEvent({ event: 'signup' }, 'user-1');

    const data = productEvent.createMany.mock.calls[0]?.[0].data;
    expect(data).toMatchObject({
      eventName: 'signup',
      userId: 'user-1',
      dedupeKey: 'signup:user-1',
      visitorId: undefined,
      metadata: undefined,
    });
    expect(data.occurredAt).toBeInstanceOf(Date);
    expect(data.occurredAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
  });

  it('keeps repeated signup side effects on one account-scoped event key', async () => {
    productEvent.createMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });

    const { recordProductEvent } = await import('@/lib/business/product-events');
    await recordProductEvent({ event: 'signup' }, 'user-1');
    await recordProductEvent({ event: 'signup' }, 'user-1');

    expect(productEvent.createMany).toHaveBeenCalledTimes(2);
    expect(productEvent.createMany.mock.calls[0]?.[0]).toMatchObject({
      data: expect.objectContaining({
        eventName: 'signup',
        userId: 'user-1',
        dedupeKey: 'signup:user-1',
        occurredAt: expect.any(Date),
      }),
      skipDuplicates: true,
    });
    expect(productEvent.createMany.mock.calls[1]?.[0]).toMatchObject({
      data: expect.objectContaining({
        eventName: 'signup',
        userId: 'user-1',
        dedupeKey: 'signup:user-1',
        occurredAt: expect.any(Date),
      }),
      skipDuplicates: true,
    });
  });

  it('persists anonymous invoice creation without an account identity', async () => {
    await recordInvoiceCreatedEvent(undefined);

    const data = productEvent.createMany.mock.calls[0]?.[0].data;
    expect(data).toMatchObject({
      eventName: 'invoice_created',
      userId: undefined,
      dedupeKey: null,
    });
    expect(data.occurredAt).toBeInstanceOf(Date);
  });

  it('records request-scoped email and PDF delivery milestones with deterministic keys', async () => {
    await recordInvoiceEmailSubmittedEvent('request-123');
    await recordInvoicePdfDeliveredEvent('request-123');

    expect(productEvent.createMany.mock.calls[0]?.[0]).toMatchObject({
      data: {
        eventName: 'email_submitted',
        userId: undefined,
        visitorId: undefined,
        dedupeKey: 'email_submitted:request-123',
        occurredAt: expect.any(Date),
      },
      skipDuplicates: true,
    });
    expect(productEvent.createMany.mock.calls[1]?.[0]).toMatchObject({
      data: {
        eventName: 'pdf_delivered',
        userId: undefined,
        visitorId: undefined,
        dedupeKey: 'pdf_delivered:request-123',
        occurredAt: expect.any(Date),
      },
      skipDuplicates: true,
    });
  });

  it('keeps anonymous invoice creation independent from signup recording', async () => {
    const { recordInvoiceCreatedEvent } = await import('@/lib/business/product-events');

    await recordInvoiceCreatedEvent(undefined, 'invoice-123');

    expect(productEvent.createMany).toHaveBeenCalledWith({
      data: expect.objectContaining({
        eventName: 'invoice_created',
        userId: undefined,
        dedupeKey: null,
        occurredAt: expect.any(Date),
      }),
      skipDuplicates: true,
    });
  });

  it('does not make invoice creation depend on event persistence', async () => {
    productEvent.createMany.mockRejectedValueOnce(new Error('event write failed'));

    await expect(recordInvoiceCreatedEvent('user-1', 'invoice-123')).resolves.toBeUndefined();
  });

  it('fails open when lifecycle telemetry reads or writes fail', async () => {
    productEvent.createMany.mockRejectedValueOnce(new Error('write failed'));
    await expect(
      recordProLifecycleEvent('user-1', { active: true, status: 'trialing' }),
    ).resolves.toBeUndefined();

    productEvent.findFirst.mockRejectedValueOnce(new Error('read failed'));
    await expect(
      recordProLifecycleEvent('user-1', { active: true, status: 'active' }),
    ).resolves.toBeUndefined();
  });

  it('keeps the client contract explicit and rejects unsafe visitor payloads', () => {
    expect(
      productEventRequestSchema.parse({
        event: 'invoice_created',
        visitorId: 'visitor_123',
        metadata: { surface: 'invoice' },
      }).event,
    ).toBe('invoice_created');
    expect(PRODUCT_EVENT_BROWSER_NAMES).not.toContain('signup');
    expect(
      productEventBrowserRequestSchema.parse({
        event: 'visitor_session_started',
        visitorId: 'visitor_123',
        dedupeHint: 'session_123',
      }).event,
    ).toBe('visitor_session_started');
    expect(productEventAcceptedSchema.parse({ accepted: true, event: 'signup' })).toEqual({
      accepted: true,
      event: 'signup',
    });
    expect(() => productEventRequestSchema.parse({ event: 'visitor_seen' })).toThrow();
    expect(() =>
      productEventBrowserRequestSchema.parse({ event: 'visitor_session_started' }),
    ).toThrow();
    expect(() =>
      productEventBrowserRequestSchema.parse({
        event: 'signup',
        visitorId: 'visitor_123',
      }),
    ).toThrow();
    expect(() =>
      productEventRequestSchema.parse({
        event: 'signup',
        visitorId: 'visitor_123',
        metadata: { source: 'person@example.com' },
      }),
    ).toThrow();
  });

  it('deduplicates visitor sessions and authenticated lifecycle events deterministically', () => {
    expect(
      buildProductEventDedupeKey(
        { event: 'visitor_session_started', visitorId: 'visitor_123', dedupeHint: 'session_123' },
        undefined,
        now,
      ),
    ).toBe('visitor_session_started:visitor_123:session_123');
    expect(
      buildProductEventDedupeKey(
        { event: 'visitor_seen', visitorId: 'visitor_123' },
        undefined,
        now,
      ),
    ).toBe('visitor_seen:visitor_123:2026-10-06');
    expect(
      buildProductEventDedupeKey(
        { event: 'trial_started', visitorId: 'visitor_123' },
        'user-1',
        now,
      ),
    ).toBe('trial_started:user-1');
    expect(
      buildProductEventDedupeKey(
        { event: 'trial_converted', visitorId: 'visitor_123' },
        'user-1',
        now,
      ),
    ).toBe('trial_converted:user-1');
    expect(
      buildProductEventDedupeKey({ event: 'signup', visitorId: 'visitor_123' }, undefined, now),
    ).toBeNull();
    expect(
      buildProductEventDedupeKey({ event: 'signup', visitorId: 'visitor_123' }, 'user-1', now),
    ).toBe('signup:user-1');
    expect(buildProductEventDedupeKey({ event: 'invoice_created' }, undefined, now)).toBeNull();
    expect(
      buildProductEventDedupeKey(
        { event: 'invoice_created', dedupeHint: 'invoice-123' },
        'user-1',
        now,
      ),
    ).toBe('invoice_created:user-1:invoice-123');
    expect(
      buildProductEventDedupeKey(
        { event: 'email_submitted', dedupeHint: 'request-123' },
        undefined,
        now,
      ),
    ).toBe('email_submitted:request-123');
    expect(
      buildProductEventDedupeKey(
        { event: 'pdf_delivered', dedupeHint: 'request-123' },
        undefined,
        now,
      ),
    ).toBe('pdf_delivered:request-123');
  });

  it('counts editor funnel steps once per browser per UTC day', () => {
    const nextDay = new Date('2026-10-07T01:00:00.000Z');
    for (const [event, hint] of [
      ['invoice_started', 'invoice-editor'],
      ['preview', 'invoice-preview'],
      ['email_entered', 'invoice-email-entered'],
    ] as const) {
      const first = buildProductEventDedupeKey(
        { event, visitorId: 'visitor_123', dedupeHint: hint },
        undefined,
        now,
      );
      const sameDay = buildProductEventDedupeKey(
        { event, visitorId: 'visitor_123', dedupeHint: hint },
        undefined,
        new Date('2026-10-06T23:59:00.000Z'),
      );
      const later = buildProductEventDedupeKey(
        { event, visitorId: 'visitor_123', dedupeHint: hint },
        undefined,
        nextDay,
      );
      expect(first).toBe(`${event}:visitor_123:${hint}:2026-10-06`);
      expect(sameDay).toBe(first);
      expect(later).toBe(`${event}:visitor_123:${hint}:2026-10-07`);
    }
    expect(
      buildProductEventDedupeKey(
        { event: 'invoice_started', visitorId: 'visitor_123', dedupeHint: 'invoice-editor' },
        'user-1',
        now,
      ),
    ).toBe('invoice_started:user-1:invoice-editor:2026-10-06');
    expect(
      buildProductEventDedupeKey(
        { event: 'invoice_started', dedupeHint: 'invoice-editor' },
        undefined,
        now,
      ),
    ).toBeNull();
  });

  it('zero-fills UTC days and aggregates distinct funnel identities', () => {
    const report = buildProductEventReport(
      [
        {
          eventName: 'visitor_seen',
          visitorId: 'visitor-1',
          userId: null,
          occurredAt: new Date('2026-09-07T23:59:59.000Z'),
        },
        {
          eventName: 'visitor_seen',
          visitorId: 'visitor-out-of-range',
          userId: null,
          occurredAt: new Date('2026-09-06T23:59:59.000Z'),
        },
        {
          eventName: 'page_view',
          visitorId: 'visitor-1',
          userId: null,
          occurredAt: new Date('2026-10-06T00:30:00.000Z'),
        },
        {
          eventName: 'invoice_created',
          visitorId: 'visitor-1',
          userId: null,
          occurredAt: new Date('2026-10-06T01:00:00.000Z'),
        },
        {
          eventName: 'invoice_created',
          visitorId: 'visitor-1',
          userId: null,
          occurredAt: new Date('2026-10-06T02:00:00.000Z'),
        },
        {
          eventName: 'invoice_started',
          visitorId: 'visitor-1',
          userId: null,
          occurredAt: new Date('2026-10-06T02:10:00.000Z'),
        },
        {
          eventName: 'preview',
          visitorId: 'visitor-1',
          userId: null,
          occurredAt: new Date('2026-10-06T02:15:00.000Z'),
        },
        {
          eventName: 'email_entered',
          visitorId: 'visitor-1',
          userId: null,
          occurredAt: new Date('2026-10-06T02:20:00.000Z'),
        },
        {
          eventName: 'email_verified',
          visitorId: 'visitor-1',
          userId: null,
          dedupeKey: 'email_verified:request-1',
          occurredAt: new Date('2026-10-06T02:25:00.000Z'),
        },
        {
          eventName: 'email_submitted',
          visitorId: null,
          userId: null,
          dedupeKey: 'email_submitted:request-1',
          occurredAt: new Date('2026-10-06T02:30:00.000Z'),
        },
        {
          eventName: 'email_submitted',
          visitorId: null,
          userId: null,
          dedupeKey: 'email_submitted:request-1',
          occurredAt: new Date('2026-10-06T02:45:00.000Z'),
        },
        {
          eventName: 'pdf_delivered',
          visitorId: null,
          userId: null,
          dedupeKey: 'pdf_delivered:request-1',
          occurredAt: new Date('2026-10-06T02:50:00.000Z'),
        },
        {
          eventName: 'pdf_downloaded',
          visitorId: 'visitor-1',
          userId: null,
          occurredAt: new Date('2026-10-06T03:00:00.000Z'),
        },
        {
          eventName: 'signup',
          visitorId: 'visitor-1',
          userId: 'user-1',
          occurredAt: new Date('2026-10-06T04:00:00.000Z'),
        },
        {
          eventName: 'trial_started',
          visitorId: 'visitor-1',
          userId: 'user-1',
          occurredAt: new Date('2026-10-06T05:00:00.000Z'),
        },
        {
          eventName: 'trial_converted',
          visitorId: null,
          userId: 'user-1',
          occurredAt: new Date('2026-10-06T06:00:00.000Z'),
        },
        {
          eventName: 'pro',
          visitorId: 'visitor-1',
          userId: 'user-1',
          occurredAt: new Date('2026-10-06T06:30:00.000Z'),
        },
        {
          eventName: 'invoice_sent',
          visitorId: null,
          userId: 'user-1',
          occurredAt: new Date('2026-10-06T07:00:00.000Z'),
        },
        {
          eventName: 'invoice_sent',
          visitorId: null,
          userId: 'user-1',
          occurredAt: new Date('2026-10-06T08:00:00.000Z'),
        },
        {
          eventName: 'invoice_paid',
          visitorId: null,
          userId: 'user-1',
          occurredAt: new Date('2026-10-06T09:00:00.000Z'),
        },
        {
          eventName: 'invoice_paid',
          visitorId: 'visitor-2',
          userId: null,
          occurredAt: new Date('2026-10-05T09:00:00.000Z'),
        },
        {
          eventName: 'invoice_paid',
          visitorId: 'visitor-out-of-range',
          userId: null,
          occurredAt: new Date('2026-09-06T09:00:00.000Z'),
        },
      ],
      now,
      PRODUCT_EVENT_REPORT_DAYS,
      'UTC',
    );

    expect(report.daily).toHaveLength(30);
    expect(report.range).toEqual({ from: '2026-09-07', to: '2026-10-06', timeZone: 'UTC' });
    expect(report.daily[0]?.counts.visitor_session_started).toBe(1);
    expect(report.daily[1]?.counts.visitor_session_started).toBe(0);
    expect(report.daily[29]?.counts.invoice_created).toBe(2);
    expect(report.daily[29]?.counts.page_view).toBe(1);
    expect(report.daily[29]?.counts.invoice_started).toBe(1);
    expect(report.daily[29]?.counts.preview).toBe(1);
    expect(report.daily[29]?.counts.email_entered).toBe(1);
    expect(report.daily[29]?.counts.email_verified).toBe(1);
    expect(report.daily[29]?.counts.pro).toBe(1);
    expect(report.daily[29]?.counts.email_submitted).toBe(2);
    expect(report.daily[29]?.counts.pdf_delivered).toBe(1);
    expect(report.daily[29]?.counts.invoice_sent).toBe(2);
    expect(report.daily[29]?.counts.invoice_paid).toBe(1);
    expect(report.daily[28]?.counts.invoice_paid).toBe(1);
    expect(report.funnel.map((step) => step.stage)).toEqual([
      'visit',
      'invoice_started',
      'preview',
      'pdf_downloaded',
      'email_entered',
      'email_verified',
      'pdf_delivered',
      'signup',
      'account_verified',
      'trial_started',
      'pro',
    ]);
    expect(report.funnel.map((step) => step.count)).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1]);
    expect(report.daily[1]?.counts.trial_converted).toBe(0);
    expect(productEventReportSchema.parse(report).funnel).toHaveLength(11);
  });

  it('keeps omitted funnel stages at zero and never infers paid conversions', () => {
    const report = buildProductEventReport(
      [
        {
          eventName: 'signup',
          visitorId: 'visitor-1',
          userId: 'user-1',
          occurredAt: new Date('2026-10-06T04:00:00.000Z'),
        },
        {
          eventName: 'invoice_paid',
          visitorId: null,
          userId: 'user-2',
          occurredAt: new Date('2026-10-06T05:00:00.000Z'),
        },
      ],
      now,
      PRODUCT_EVENT_REPORT_DAYS,
      'UTC',
    );

    expect(report.funnel).toEqual([
      { stage: 'visit', label: 'Distinct visitors', count: 0 },
      { stage: 'invoice_started', label: 'Invoice started', count: 0 },
      { stage: 'preview', label: 'Saw invoice form', count: 0 },
      { stage: 'pdf_downloaded', label: 'PDF downloaded', count: 0 },
      { stage: 'email_entered', label: 'Email entered', count: 0 },
      { stage: 'email_verified', label: 'Invoice email verified', count: 0 },
      { stage: 'pdf_delivered', label: 'PDF delivered', count: 0 },
      { stage: 'signup', label: 'Signup', count: 1 },
      { stage: 'account_verified', label: 'Account email verified', count: 0 },
      { stage: 'trial_started', label: 'Trial started', count: 0 },
      { stage: 'pro', label: 'Pro', count: 0 },
    ]);
  });

  it('uses an inclusive UTC range and excludes test and bot traffic from counts', () => {
    const report = buildProductEventReport(
      [
        {
          eventName: 'page_view',
          visitorId: 'visitor-normal',
          userId: null,
          occurredAt: new Date('2026-10-01T00:00:00.000Z'),
        },
        {
          eventName: 'page_view',
          visitorId: 'visitor-test',
          userId: null,
          isTestTraffic: true,
          occurredAt: new Date('2026-10-01T01:00:00.000Z'),
        },
        {
          eventName: 'page_view',
          visitorId: 'visitor-bot',
          userId: null,
          isBotTraffic: true,
          occurredAt: new Date('2026-10-02T23:59:59.000Z'),
        },
      ],
      { start: '2026-10-01', end: '2026-10-02' },
      PRODUCT_EVENT_REPORT_DAYS,
      'UTC',
    );

    expect(report.range).toEqual({ from: '2026-10-01', to: '2026-10-02', timeZone: 'UTC' });
    expect(report.daily).toHaveLength(2);
    expect(report.daily[0]?.counts.page_view).toBe(1);
    expect(report.daily[1]?.counts.page_view).toBe(0);
    expect(report.funnel[0]).toEqual({ stage: 'visit', label: 'Distinct visitors', count: 1 });
  });
});
