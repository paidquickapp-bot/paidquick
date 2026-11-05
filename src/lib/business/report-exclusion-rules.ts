// @polsia:user-owned — shared owner/test report exclusion rules.

export const DEFAULT_REPORT_EMAIL_EXCLUSIONS = [
  'william.wallace4@me.com',
  'william.wallace4@icloud.com',
  'wwallace66@gmail.com',
  'william@tanklw.com',
  'william@instantbywilliam.com',
  'william@investwisepartners.com',
  'investwisepartners@gmail.com',
  'william@wiwallace.com',
  'columbialeads94@gmail.com',
  '*@example.invalid',
] as const;

export function normalizeReportEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isReportExcludedEmail(email: string, exclusions: ReadonlySet<string>): boolean {
  const normalized = normalizeReportEmail(email);
  return (
    exclusions.has(normalized) ||
    (exclusions.has('*@example.invalid') && normalized.endsWith('@example.invalid'))
  );
}

export type ReportExclusionContext = {
  emails: ReadonlySet<string>;
  userIds: ReadonlySet<string>;
  visitorIds: ReadonlySet<string>;
  guestSessionIds: ReadonlySet<string>;
};

export function buildReportExclusionContext(input: {
  emails: readonly string[];
  ownerEmail?: string | null;
  users: readonly { id: string; email: string }[];
  qaAccounts: readonly { userId: string; email: string }[];
  linkedEvents: readonly { userId: string | null; visitorId: string | null }[];
  guestSessions: readonly { id?: string; email: string; visitorId: string | null }[];
}): ReportExclusionContext {
  const emails = new Set(input.emails.map(normalizeReportEmail).filter(Boolean));
  if (input.ownerEmail?.trim()) emails.add(normalizeReportEmail(input.ownerEmail));

  const userIds = new Set<string>();
  for (const user of input.users) {
    if (isReportExcludedEmail(user.email, emails)) userIds.add(user.id);
  }
  for (const account of input.qaAccounts) {
    userIds.add(account.userId);
    if (account.email.trim()) emails.add(normalizeReportEmail(account.email));
  }

  const visitorIds = new Set<string>();
  const guestSessionIds = new Set<string>();
  for (const event of input.linkedEvents) {
    if (event.userId && userIds.has(event.userId) && event.visitorId) {
      visitorIds.add(event.visitorId);
    }
  }
  for (const session of input.guestSessions) {
    const excludedSession =
      isReportExcludedEmail(session.email, emails) ||
      (session.visitorId ? visitorIds.has(session.visitorId) : false);
    if (session.visitorId && excludedSession) {
      visitorIds.add(session.visitorId);
    }
    if (session.id && excludedSession) guestSessionIds.add(session.id);
  }

  return { emails, userIds, visitorIds, guestSessionIds };
}

export function reportEventIsExcluded(
  event: {
    userId: string | null;
    visitorId: string | null;
    eventName?: string;
    dedupeKey?: string | null;
  },
  context: ReportExclusionContext,
): boolean {
  // Free-invoice email steps carry the guest request id as the last part of their dedupe key
  // (email_submitted:<id>, email_verified:<id> or older email_verified:<visitor>:<id>, pdf_delivered:<id>).
  const guestStep =
    event.eventName === 'pdf_delivered' ||
    event.eventName === 'email_submitted' ||
    (event.eventName === 'email_verified' && !event.userId);
  const guestSessionId =
    guestStep && event.dedupeKey?.startsWith(`${event.eventName}:`)
      ? (event.dedupeKey.split(':').pop() ?? null)
      : null;
  return Boolean(
    (event.userId && context.userIds.has(event.userId)) ||
      (event.visitorId && context.visitorIds.has(event.visitorId)) ||
      (guestSessionId && context.guestSessionIds.has(guestSessionId)),
  );
}
