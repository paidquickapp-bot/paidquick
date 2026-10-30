// @polsia:user-owned — owner/test exclusion matching coverage.

import { describe, expect, it } from 'vitest';
import {
  buildReportExclusionContext,
  isReportExcludedEmail,
  normalizeReportEmail,
  reportEventIsExcluded,
} from '@/lib/business/report-exclusion-rules';

describe('report email exclusions', () => {
  it('matches exact email addresses case-insensitively', () => {
    const exclusions = new Set(['owner@example.test']);

    expect(isReportExcludedEmail('OWNER@Example.Test', exclusions)).toBe(true);
    expect(isReportExcludedEmail('customer@example.test', exclusions)).toBe(false);
    expect(normalizeReportEmail(' Owner@Example.Test ')).toBe('owner@example.test');
  });

  it('matches every address at the configured example.invalid domain', () => {
    const exclusions = new Set(['*@example.invalid']);

    expect(isReportExcludedEmail('QA@Example.Invalid', exclusions)).toBe(true);
    expect(isReportExcludedEmail('person@example.test', exclusions)).toBe(false);
  });

  it('excludes earlier guest events after their email or visitor identity is linked', () => {
    const context = buildReportExclusionContext({
      emails: ['owner@example.test', '*@example.invalid'],
      ownerEmail: 'Owner@Example.Test',
      users: [
        { id: 'owner-user', email: 'owner@example.test' },
        { id: 'regular-user', email: 'regular@example.test' },
      ],
      qaAccounts: [{ userId: 'qa-user', email: 'qa@example.test' }],
      linkedEvents: [
        { userId: 'owner-user', visitorId: 'visitor-owner-123' },
        { userId: 'qa-user', visitorId: 'visitor-qa-123' },
      ],
      guestSessions: [
        { id: 'owner-session', email: 'OWNER@example.test', visitorId: 'visitor-owner-123' },
        { id: 'qa-session', email: 'qa@example.test', visitorId: 'visitor-qa-123' },
        { email: 'customer@example.test', visitorId: 'visitor-owner-123' },
        { email: 'customer@example.test', visitorId: 'visitor-customer-123' },
      ],
    });
    const sourceEvents = [
      { userId: null, visitorId: 'visitor-owner-123' },
      { userId: null, visitorId: 'visitor-qa-123' },
      { userId: 'owner-user', visitorId: null },
      { userId: 'qa-user', visitorId: null },
      { userId: 'regular-user', visitorId: 'visitor-customer-123' },
    ] as const;

    expect(sourceEvents.map((event) => reportEventIsExcluded(event, context))).toEqual([
      true,
      true,
      true,
      true,
      false,
    ]);
    expect(sourceEvents).toHaveLength(5);
    expect(context.visitorIds).toEqual(new Set(['visitor-owner-123', 'visitor-qa-123']));
    expect(context.guestSessionIds).toEqual(new Set(['owner-session', 'qa-session']));
    expect(
      reportEventIsExcluded(
        {
          userId: null,
          visitorId: null,
          eventName: 'pdf_delivered',
          dedupeKey: 'pdf_delivered:owner-session',
        },
        context,
      ),
    ).toBe(true);
  });
});
