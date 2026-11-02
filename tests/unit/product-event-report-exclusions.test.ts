// @polsia:user-owned — product funnel respects owner, QA and linked guest identities.
// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  productEventFindMany: vi.fn(),
  exclusionFindMany: vi.fn(),
  qaAccountFindMany: vi.fn(),
  userFindMany: vi.fn(),
  guestIdentityFindMany: vi.fn(),
  guestSessionFindMany: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  prisma: {
    productEvent: { findMany: mocks.productEventFindMany },
    reportEmailExclusion: { findMany: mocks.exclusionFindMany },
    qaUserAccount: { findMany: mocks.qaAccountFindMany },
    user: { findMany: mocks.userFindMany },
    guestInvoiceIdentity: { findMany: mocks.guestIdentityFindMany },
    guestInvoiceSession: { findMany: mocks.guestSessionFindMany },
  },
}));

import { getProductEventReport } from '@/lib/business/product-events';

describe('admin product event report exclusions', () => {
  beforeEach(() => {
    process.env.POLSIA_OWNER_EMAIL = 'owner@example.test';
    mocks.productEventFindMany.mockReset();
    mocks.exclusionFindMany.mockReset().mockResolvedValue([{ email: 'privacy@example.test' }]);
    mocks.qaAccountFindMany
      .mockReset()
      .mockResolvedValue([{ userId: 'qa-user', email: 'qa@example.test' }]);
    mocks.userFindMany.mockReset().mockResolvedValue([
      { id: 'owner-user', email: 'owner@example.test' },
      { id: 'customer-user', email: 'customer@example.test' },
    ]);
    mocks.guestIdentityFindMany.mockReset().mockResolvedValue([
      { id: 'guest-owner-identity', email: 'owner@example.test' },
      { id: 'guest-qa-identity', email: 'qa@example.test' },
      { id: 'guest-email-identity', email: 'privacy@example.test' },
    ]);
    mocks.guestSessionFindMany.mockReset().mockResolvedValue([
      {
        email: 'earlier-guest@example.test',
        guestIdentityId: 'guest-owner-identity',
        visitorId: 'visitor-owner-123',
      },
      {
        email: 'qa@example.test',
        guestIdentityId: 'guest-qa-identity',
        visitorId: 'visitor-qa-123',
      },
      {
        email: 'earlier-guest@example.test',
        guestIdentityId: 'guest-email-identity',
        visitorId: 'visitor-email-linked-123',
      },
      { email: 'customer@example.test', guestIdentityId: null, visitorId: 'visitor-owner-123' },
      { email: 'customer@example.test', guestIdentityId: null, visitorId: 'visitor-clean-123' },
    ]);
  });

  it('removes earlier guest funnel events linked later to an excluded email or visitor', async () => {
    const sourceEvents = [
      {
        eventName: 'page_view',
        visitorId: 'visitor-owner-123',
        userId: null,
        dedupeKey: null,
        metadata: null,
        isTestTraffic: false,
        isBotTraffic: false,
        occurredAt: new Date('2026-10-25T08:00:00.000Z'),
      },
      {
        eventName: 'page_view',
        visitorId: 'visitor-qa-123',
        userId: null,
        dedupeKey: null,
        metadata: null,
        isTestTraffic: false,
        isBotTraffic: false,
        occurredAt: new Date('2026-10-25T08:01:00.000Z'),
      },
      {
        eventName: 'page_view',
        visitorId: 'visitor-email-linked-123',
        userId: null,
        dedupeKey: null,
        metadata: null,
        isTestTraffic: false,
        isBotTraffic: false,
        occurredAt: new Date('2026-10-25T08:01:30.000Z'),
      },
      {
        eventName: 'page_view',
        visitorId: 'visitor-clean-123',
        userId: null,
        dedupeKey: null,
        metadata: null,
        isTestTraffic: false,
        isBotTraffic: false,
        occurredAt: new Date('2026-10-25T08:02:00.000Z'),
      },
      {
        eventName: 'page_view',
        visitorId: null,
        userId: 'owner-user',
        dedupeKey: null,
        metadata: null,
        isTestTraffic: false,
        isBotTraffic: false,
        occurredAt: new Date('2026-10-25T08:03:00.000Z'),
      },
      {
        eventName: 'signup',
        visitorId: null,
        userId: 'qa-user',
        dedupeKey: null,
        metadata: null,
        isTestTraffic: true,
        isBotTraffic: false,
        occurredAt: new Date('2026-10-25T08:04:00.000Z'),
      },
    ];
    mocks.productEventFindMany.mockResolvedValueOnce(sourceEvents).mockResolvedValueOnce([
      { userId: 'owner-user', visitorId: 'visitor-owner-123' },
      { userId: 'qa-user', visitorId: 'visitor-qa-123' },
    ]);

    const report = await getProductEventReport(
      { start: '2026-10-25', end: '2026-10-25' },
      new Date('2026-10-25T12:00:00.000Z'),
    );

    expect(report.funnel[0]).toEqual({ stage: 'visit', label: 'Distinct visitors', count: 1 });
    expect(report.funnel.find((step) => step.stage === 'signup')?.count).toBe(0);
    expect(report.daily[0]?.counts.page_view).toBe(1);
    expect(sourceEvents).toHaveLength(6);
    expect(sourceEvents[0]?.visitorId).toBe('visitor-owner-123');
    expect(mocks.productEventFindMany).toHaveBeenCalledTimes(2);
  });
});
