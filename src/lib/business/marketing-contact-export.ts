// @polsia:user-owned — consent-filtered admin CSV snapshot.

import 'server-only';

import { prisma } from '@/lib/db';
import { resolveReportDateRange } from './report-range';

function csvCell(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

export async function getMarketingContactExport(input: { start?: string; end?: string }) {
  const range = resolveReportDateRange(input);
  const dateWhere =
    range.startAt && range.endExclusive
      ? { createdAt: { gte: range.startAt, lt: range.endExclusive } }
      : undefined;

  const [users, consents, guests] = await Promise.all([
    prisma.user.findMany({ where: dateWhere, select: { id: true, email: true, createdAt: true } }),
    prisma.accountMarketingConsent.findMany({
      where: { marketingOptIn: true, marketingOptedOutAt: null },
      select: { userId: true },
    }),
    prisma.guestInvoiceSession.findMany({
      where: {
        ...dateWhere,
        marketingOptIn: true,
        marketingOptedOutAt: null,
      },
      select: { email: true, createdAt: true },
    }),
  ]);

  const optedInUserIds = new Set(consents.map((consent) => consent.userId));
  const rows: Array<[string, string, string, string]> = [
    ...users
      .filter((user) => optedInUserIds.has(user.id))
      .map((user): [string, string, string, string] => [
        user.email,
        user.createdAt.toISOString(),
        'account',
        'opted_in',
      ]),
    ...guests.map((guest): [string, string, string, string] => [
      guest.email,
      guest.createdAt.toISOString(),
      'guest',
      'opted_in',
    ]),
  ].sort((left, right) => {
    const dateOrder = left[1].localeCompare(right[1]);
    return dateOrder || left[0].localeCompare(right[0]);
  });

  const csv = [
    ['Email', 'Date (UTC)', 'Status', 'Consent status'].map(csvCell).join(','),
    ...rows.map((row) => row.map(csvCell).join(',')),
    '',
  ].join('\n');

  return {
    filename: `paidquick-marketing-contacts-${range.start ?? 'all'}-${range.end ?? 'all'}.csv`,
    csv,
    records: rows.length,
  };
}
