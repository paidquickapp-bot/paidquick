// @polsia:user-owned — TikTok attribution report coverage.

import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({ prisma: { productEvent: { findMany: vi.fn() } } }));

import { buildTikTokCampaignReport } from '@/lib/business/tiktok-campaign-report';

const now = new Date('2026-10-20T12:00:00.000Z');

describe('TikTok campaign report', () => {
  it('separates TikTok visits, signup, trial, and paid conversion identities', () => {
    const report = buildTikTokCampaignReport(
      [
        {
          eventName: 'page_view',
          visitorId: 'visitor-tiktok',
          userId: null,
          metadata: {
            landing_path: '/pricing',
            source: 'tiktok',
            attribution_verified: true,
            attribution_method: 'ttclid',
          },
          occurredAt: new Date('2026-10-20T09:00:00.000Z'),
        },
        {
          eventName: 'signup',
          visitorId: 'visitor-tiktok',
          userId: 'user-tiktok',
          metadata: { source: 'tiktok', attribution_verified: true, attribution_method: 'ttclid' },
          occurredAt: new Date('2026-10-20T09:05:00.000Z'),
        },
        {
          eventName: 'trial_started',
          visitorId: 'visitor-tiktok',
          userId: 'user-tiktok',
          metadata: {
            status: 'trialing',
            source: 'tiktok',
            attribution_verified: true,
            attribution_method: 'ttclid',
          },
          occurredAt: new Date('2026-10-20T09:10:00.000Z'),
        },
        {
          eventName: 'trial_converted',
          visitorId: null,
          userId: 'user-tiktok',
          metadata: {
            status: 'active',
            source: 'tiktok',
            attribution_verified: true,
            attribution_method: 'ttclid',
          },
          occurredAt: new Date('2026-10-20T09:15:00.000Z'),
        },
        {
          eventName: 'signup',
          visitorId: 'visitor-organic',
          userId: 'user-organic',
          metadata: { source: 'organic' },
          occurredAt: new Date('2026-10-20T09:20:00.000Z'),
        },
      ],
      now,
    );

    expect(report).toEqual({
      range: { from: '2026-09-21', to: '2026-10-20', timeZone: 'UTC' },
      visits: 1,
      signups: 1,
      trialStarts: 1,
      paidConversions: 1,
    });
  });
});
