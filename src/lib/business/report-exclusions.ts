// @polsia:user-owned — shared server-side report exclusion and identity lookup.

import 'server-only';

import type { Prisma } from '@prisma/client';
import {
  buildReportExclusionContext,
  DEFAULT_REPORT_EMAIL_EXCLUSIONS,
  isReportExcludedEmail,
  type ReportExclusionContext,
} from '@/lib/business/report-exclusion-rules';
import { prisma } from '@/lib/db';

export type { ReportExclusionContext } from '@/lib/business/report-exclusion-rules';

export async function listReportEmailExclusions() {
  return prisma.reportEmailExclusion.findMany({
    where: { enabled: true },
    orderBy: { email: 'asc' },
    select: { email: true, isDefault: true },
  });
}

export async function addReportEmailExclusion(email: string) {
  const normalized = email.trim().toLowerCase();
  const isDefault = (DEFAULT_REPORT_EMAIL_EXCLUSIONS as readonly string[]).includes(normalized);
  return prisma.reportEmailExclusion.upsert({
    where: { email: normalized },
    create: { email: normalized, enabled: true, isDefault },
    update: { enabled: true },
    select: { email: true, isDefault: true },
  });
}

export async function removeReportEmailExclusion(email: string) {
  const normalized = email.trim().toLowerCase();
  const row = await prisma.reportEmailExclusion.findUnique({
    where: { email: normalized },
    select: { email: true, enabled: true },
  });
  if (!row?.enabled) return null;
  await prisma.reportEmailExclusion.update({
    where: { email: normalized },
    data: { enabled: false },
  });
  return { email: normalized };
}

export async function getReportExclusionContext(): Promise<ReportExclusionContext> {
  const [rows, qaAccounts] = await Promise.all([
    prisma.reportEmailExclusion.findMany({
      where: { enabled: true },
      select: { email: true },
    }),
    prisma.qaUserAccount.findMany({ select: { userId: true, email: true } }),
  ]);
  const emails = new Set([
    ...rows.map((row) => row.email.trim().toLowerCase()),
    ...qaAccounts.map((account) => account.email.trim().toLowerCase()),
    ...(process.env.POLSIA_OWNER_EMAIL?.trim()
      ? [process.env.POLSIA_OWNER_EMAIL.trim().toLowerCase()]
      : []),
  ]);
  const exactEmails = [...emails].filter((email) => !email.startsWith('*@'));
  const userConditions: Prisma.UserWhereInput[] = [];
  if (exactEmails.length > 0) {
    userConditions.push({ email: { in: exactEmails, mode: 'insensitive' } });
  }
  if (emails.has('*@example.invalid')) {
    userConditions.push({ email: { endsWith: '@example.invalid', mode: 'insensitive' } });
  }
  const qaUserIds = new Set(qaAccounts.map((account) => account.userId));
  const users =
    userConditions.length > 0
      ? await prisma.user.findMany({
          where: { OR: userConditions },
          select: { id: true, email: true },
        })
      : [];
  const linkedUserIds = new Set([...qaUserIds, ...users.map((user) => user.id)]);
  const linkedEvents =
    linkedUserIds.size > 0
      ? await prisma.productEvent.findMany({
          where: {
            userId: { in: [...linkedUserIds] },
            visitorId: { not: null },
          },
          select: { userId: true, visitorId: true },
        })
      : [];
  const linkedEventsForExcludedUsers = linkedEvents.filter(
    (event) => event.userId && linkedUserIds.has(event.userId),
  );
  const visitorIds = new Set(
    linkedEventsForExcludedUsers.flatMap((event) => (event.visitorId ? [event.visitorId] : [])),
  );
  const guestIdentityConditions: Prisma.GuestInvoiceIdentityWhereInput[] = [];
  if (exactEmails.length > 0) {
    guestIdentityConditions.push({ email: { in: exactEmails, mode: 'insensitive' } });
  }
  if (emails.has('*@example.invalid')) {
    guestIdentityConditions.push({ email: { endsWith: '@example.invalid', mode: 'insensitive' } });
  }
  const guestIdentities =
    guestIdentityConditions.length > 0
      ? await prisma.guestInvoiceIdentity.findMany({
          where: { OR: guestIdentityConditions },
          select: { id: true, email: true },
        })
      : [];
  const guestConditions: Prisma.GuestInvoiceSessionWhereInput[] = [];
  if (exactEmails.length > 0) {
    guestConditions.push({ email: { in: exactEmails, mode: 'insensitive' } });
  }
  if (emails.has('*@example.invalid')) {
    guestConditions.push({ email: { endsWith: '@example.invalid', mode: 'insensitive' } });
  }
  if (guestIdentities.length > 0) {
    guestConditions.push({
      guestIdentityId: { in: guestIdentities.map((identity) => identity.id) },
    });
  }
  if (visitorIds.size > 0) guestConditions.push({ visitorId: { in: [...visitorIds] } });
  const guestSessions =
    guestConditions.length > 0
      ? await prisma.guestInvoiceSession.findMany({
          where: { OR: guestConditions },
          select: { id: true, email: true, guestIdentityId: true, visitorId: true },
        })
      : [];
  const excludedGuestIdentityIds = new Set(guestIdentities.map((identity) => identity.id));
  const guestIdentityById = new Map(
    guestIdentities.map((identity) => [identity.id, identity.email]),
  );

  return buildReportExclusionContext({
    emails: [...emails],
    ownerEmail: process.env.POLSIA_OWNER_EMAIL,
    users,
    qaAccounts,
    linkedEvents: linkedEventsForExcludedUsers,
    guestSessions: guestSessions
      .map((session) => ({
        id: session.id,
        email: session.guestIdentityId
          ? (guestIdentityById.get(session.guestIdentityId) ?? session.email)
          : session.email,
        guestIdentityId: session.guestIdentityId,
        visitorId: session.visitorId,
      }))
      .filter(
        (session) =>
          (session.guestIdentityId && excludedGuestIdentityIds.has(session.guestIdentityId)) ||
          isReportExcludedEmail(session.email, emails) ||
          (session.visitorId ? visitorIds.has(session.visitorId) : false),
      ),
  });
}
