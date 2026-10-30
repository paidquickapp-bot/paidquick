// @polsia:user-owned — private UTC date-scoped invoice PDF usage aggregation.

import 'server-only';

import {
  FREE_INVOICE_PDF_LIMIT,
  invoiceUsageIdentityForEmail,
  normalizeInvoiceUsageEmail,
} from '@/lib/business/invoice-pdf-usage';
import { isReportExcludedEmail } from '@/lib/business/report-exclusion-rules';
import { getReportExclusionContext } from '@/lib/business/report-exclusions';
import {
  type InvoiceUsageReport,
  invoiceUsageReportSchema,
} from '@/lib/contracts/invoice-usage-report';
import { prisma } from '@/lib/db';
import { resolveReportDateRange } from './report-range';

function startOfUtcMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function addUtcDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function defaultRange(now: Date) {
  const start = startOfUtcMonth(now);
  const end = startOfUtcMonth(addUtcDays(now, 32));
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
    startAt: start,
    endExclusive: end,
  };
}

type DownloadAggregate = {
  identityKey: string;
  userId: string | null;
  guestInvoiceSessionId: string | null;
  used: number;
  reserved: number;
  lastSuccessfulDownloadAt: Date | null;
};

export async function getInvoiceUsageReport(
  inputOrNow: { start?: string; end?: string } | Date = {},
  providedNow = new Date(),
): Promise<InvoiceUsageReport> {
  const input = inputOrNow instanceof Date ? {} : inputOrNow;
  const now = inputOrNow instanceof Date ? inputOrNow : providedNow;
  const selected =
    input.start && input.end
      ? resolveReportDateRange({ start: input.start, end: input.end })
      : defaultRange(now);
  if (!selected.startAt || !selected.endExclusive) {
    throw new Error('Invoice usage reports require a complete date range.');
  }

  const [users, guestIdentities, guestSessions, downloads, exclusions] = await Promise.all([
    prisma.user.findMany({ select: { id: true, email: true } }),
    prisma.guestInvoiceIdentity.findMany({ select: { email: true } }),
    prisma.guestInvoiceSession.findMany({ select: { id: true, email: true, visitorId: true } }),
    prisma.invoicePdfDownload.findMany({
      where: {
        OR: [
          {
            status: 'succeeded',
            completedAt: { gte: selected.startAt, lt: selected.endExclusive },
          },
          {
            status: { in: ['reserved', 'held'] },
            reservedAt: { gte: selected.startAt, lt: selected.endExclusive },
          },
        ],
      },
      select: {
        identityKey: true,
        userId: true,
        guestInvoiceSessionId: true,
        status: true,
        completedAt: true,
        reservedAt: true,
      },
    }),
    getReportExclusionContext(),
  ]);

  const excludedGuestSessionIds = new Set(
    guestSessions
      .filter(
        (session) =>
          isReportExcludedEmail(session.email, exclusions.emails) ||
          (session.visitorId ? exclusions.visitorIds.has(session.visitorId) : false),
      )
      .map((session) => session.id),
  );

  const userById = new Map(users.map((user) => [user.id, user.email]));
  const guestEmailBySessionId = new Map(
    guestSessions.map((session) => [session.id, session.email]),
  );
  const guestEmailByIdentity = new Map(
    [...guestIdentities, ...guestSessions].map((row) => [
      invoiceUsageIdentityForEmail(row.email),
      normalizeInvoiceUsageEmail(row.email),
    ]),
  );
  const aggregates = new Map<string, DownloadAggregate>();

  for (const download of downloads) {
    if (
      (download.userId && exclusions.userIds.has(download.userId)) ||
      (download.guestInvoiceSessionId &&
        excludedGuestSessionIds.has(download.guestInvoiceSessionId))
    ) {
      continue;
    }
    const key = download.userId ? `user:${download.userId}` : `guest:${download.identityKey}`;
    const current = aggregates.get(key) ?? {
      identityKey: download.identityKey,
      userId: download.userId,
      guestInvoiceSessionId: download.guestInvoiceSessionId,
      used: 0,
      reserved: 0,
      lastSuccessfulDownloadAt: null,
    };
    if (download.status === 'succeeded' && download.completedAt) {
      current.used += 1;
      if (
        !current.lastSuccessfulDownloadAt ||
        download.completedAt > current.lastSuccessfulDownloadAt
      ) {
        current.lastSuccessfulDownloadAt = download.completedAt;
      }
    } else if (download.status === 'reserved' || download.status === 'held') {
      current.reserved += 1;
    }
    aggregates.set(key, current);
  }

  const rows = [...aggregates.values()]
    .map((aggregate) => {
      const email = aggregate.userId
        ? userById.get(aggregate.userId)
        : aggregate.guestInvoiceSessionId
          ? guestEmailBySessionId.get(aggregate.guestInvoiceSessionId)
          : guestEmailByIdentity.get(aggregate.identityKey);
      if (!email || isReportExcludedEmail(email, exclusions.emails)) return null;
      return {
        id: aggregate.userId ? `user:${aggregate.userId}` : `guest:${email}`,
        email: normalizeInvoiceUsageEmail(email),
        identityType: aggregate.userId ? ('signed_in_user' as const) : ('guest_email' as const),
        used: aggregate.used,
        reserved: aggregate.reserved,
        limit: FREE_INVOICE_PDF_LIMIT as 3,
        lastSuccessfulDownloadAt: aggregate.lastSuccessfulDownloadAt?.toISOString() ?? null,
        reachedLimit: aggregate.used >= FREE_INVOICE_PDF_LIMIT,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .sort((left, right) => left.email.localeCompare(right.email));

  return invoiceUsageReportSchema.parse({
    generatedAt: now.toISOString(),
    period: {
      start: selected.start,
      end: selected.end,
      startsAt: selected.startAt.toISOString(),
      endsAt: selected.endExclusive.toISOString(),
    },
    totals: {
      used: rows.reduce((total, row) => total + row.used, 0),
      reserved: rows.reduce((total, row) => total + row.reserved, 0),
    },
    rows,
  });
}
