// @polsia:user-owned — explicit QA recipient matching and email link extraction.
import 'server-only';

import { prisma } from '@/lib/db';

export interface QaRecipientLabel {
  kind: 'user' | 'client';
  accountId: string;
  email: string;
}

export interface EmailLink {
  label: string;
  url: string;
}

const EMAIL_PATTERN =
  /[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+/gi;
const ANCHOR_PATTERN = /<a\b[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a\s*>/gi;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function safeLink(url: string): boolean {
  return /^(https?:\/\/|mailto:)/i.test(url);
}

export function recipientEmailAddresses(to: string): string[] {
  return [...new Set(to.match(EMAIL_PATTERN)?.map(normalizeEmail) ?? [])];
}

export function classifyQaRecipient(
  to: string,
  labels: QaRecipientLabel[],
): QaRecipientLabel | null {
  const recipients = new Set(recipientEmailAddresses(to));
  return labels.find((label) => recipients.has(normalizeEmail(label.email))) ?? null;
}

export async function resolveQaRecipient(to: string): Promise<QaRecipientLabel | null> {
  const addresses = recipientEmailAddresses(to);
  if (addresses.length === 0) return null;

  const emailFilters = addresses.map((email) => ({
    email: { equals: email, mode: 'insensitive' as const },
  }));
  const [userMarkers, clients] = await Promise.all([
    prisma.qaUserAccount.findMany({
      where: { OR: emailFilters },
      select: { id: true, email: true, userId: true },
    }),
    prisma.savedClient.findMany({
      where: { OR: emailFilters },
      select: { id: true, email: true },
    }),
  ]);

  const [users, clientMarkers] = await Promise.all([
    userMarkers.length > 0
      ? prisma.user.findMany({
          where: { id: { in: userMarkers.map((marker) => marker.userId) } },
          select: { id: true, email: true },
        })
      : [],
    clients.length > 0
      ? prisma.qaClientAccount.findMany({
          where: { savedClientId: { in: clients.map((client) => client.id) } },
          select: { id: true, savedClientId: true },
        })
      : [],
  ]);

  const userById = new Map(users.map((user) => [user.id, user]));
  const _clientById = new Map(clients.map((client) => [client.id, client]));
  const clientMarkerById = new Map(clientMarkers.map((marker) => [marker.savedClientId, marker]));
  const labels: QaRecipientLabel[] = [
    ...userMarkers.flatMap((marker) => {
      const user = userById.get(marker.userId);
      if (!user || normalizeEmail(marker.email) !== normalizeEmail(user.email)) return [];
      return [{ kind: 'user' as const, accountId: marker.id, email: user.email }];
    }),
    ...clients.flatMap((client) => {
      const marker = clientMarkerById.get(client.id);
      if (!marker || !client.email) return [];
      return [{ kind: 'client' as const, accountId: marker.id, email: client.email }];
    }),
  ];

  return classifyQaRecipient(to, labels);
}

export function extractEmailLinks(html: string, text: string): EmailLink[] {
  const links = new Map<string, EmailLink>();
  for (const match of html.matchAll(ANCHOR_PATTERN)) {
    const rawUrl = match[1] ?? match[2] ?? '';
    const url = decodeHtml(rawUrl).trim();
    if (!safeLink(url)) continue;
    const label = decodeHtml((match[3] ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')).trim();
    links.set(url, { label: label || url, url });
  }

  const textUrlPattern = /https?:\/\/[^\s<>"']+/gi;
  for (const rawUrl of text.match(textUrlPattern) ?? []) {
    const url = rawUrl.replace(/[),.;!?]+$/, '');
    if (safeLink(url) && !links.has(url)) links.set(url, { label: url, url });
  }

  return [...links.values()];
}

export function pdfLinksFromEmailLinks(links: EmailLink[]): EmailLink[] {
  return links.filter((link) => {
    if (/\bpdf\b|download/i.test(link.label)) return true;
    try {
      return (
        /\.pdf$/i.test(new URL(link.url).pathname) ||
        /\/pdf(?:\/|$)/i.test(new URL(link.url).pathname)
      );
    } catch {
      return false;
    }
  });
}
