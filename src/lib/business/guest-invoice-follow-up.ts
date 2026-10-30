// @polsia:user-owned — consent-gated guest invoice follow-up orchestration.
import 'server-only';

import { canonicalUrl } from '@/lib/business/canonical-url';
import {
  type GuestInvoiceFollowUpStep,
  guestInvoiceFollowUpEmail,
} from '@/lib/business/guest-invoice-email';
import { hashGuestSecret } from '@/lib/business/guest-invoice-verification';
import { prisma } from '@/lib/db';
import { isEmailDeliveryAccepted, sendLoggedEmail } from '@/lib/email/delivery';
import { documentSpecSchema } from '@/lib/pdf/schema';

const CLAIM_LOCK_MS = 10 * 60 * 1000;
const FOLLOW_UP_DELAYS_MS = [0, 2 * 24 * 60 * 60 * 1000, 5 * 24 * 60 * 60 * 1000] as const;
const FOLLOW_UP_STEPS = [1, 2, 3] as const satisfies readonly GuestInvoiceFollowUpStep[];
// Promotional sends stay off until the owner separately reviews recipients and authorizes them.
const PROMOTIONAL_SENDS_AUTHORIZED = false;

type InvoiceContext = {
  clientName: string;
  invoiceNumber: string;
  amountCents: number;
  dueDate: string;
};

function metaValue(document: { meta?: Array<{ label: string; value: string }> }, label: string) {
  return document.meta?.find((row) => row.label === label)?.value.trim() ?? '';
}

function invoiceContext(value: unknown): InvoiceContext | null {
  const parsed = documentSpecSchema.safeParse(value);
  if (!parsed.success || !parsed.data.totalCents || parsed.data.totalCents <= 0) return null;
  const invoiceNumber = metaValue(parsed.data, 'Invoice number');
  const billTo = metaValue(parsed.data, 'Bill to');
  const dueDate = metaValue(parsed.data, 'Due date') || metaValue(parsed.data, 'Due');
  const clientName = billTo.split('|')[0]?.trim() ?? '';
  if (!invoiceNumber || invoiceNumber === 'Draft' || !clientName || !dueDate) return null;
  return { clientName, invoiceNumber, amountCents: parsed.data.totalCents, dueDate };
}

/** Derive an opaque unsubscribe value without storing the raw value in the database. */
export function guestInvoiceUnsubscribeToken(session: {
  id: string;
  accessTokenHash: string;
}): string {
  return `${session.id}.${hashGuestSecret(`${session.id}:paidquick-marketing:${session.accessTokenHash}`)}`;
}

export async function ensureGuestInvoiceFollowUpSequence(sessionId: string): Promise<boolean> {
  const session = await prisma.guestInvoiceSession.findUnique({ where: { id: sessionId } });
  if (!session || !session.marketingOptIn || session.marketingOptedOutAt || !session.verifiedAt) {
    return false;
  }
  const verifiedAt = session.verifiedAt;
  const context = invoiceContext(session.documentSpec);
  if (!context) return false;

  await prisma.$transaction(
    FOLLOW_UP_STEPS.map((step, index) =>
      prisma.guestInvoiceFollowUp.upsert({
        where: { guestInvoiceSessionId_step: { guestInvoiceSessionId: session.id, step } },
        create: {
          guestInvoiceSessionId: session.id,
          step,
          dueAt: new Date(verifiedAt.getTime() + (FOLLOW_UP_DELAYS_MS[index] ?? 0)),
        },
        update: {},
      }),
    ),
  );
  return true;
}

function isEligible(session: {
  marketingOptIn: boolean;
  marketingOptedOutAt: Date | null;
  verifiedAt: Date | null;
}): boolean {
  return session.marketingOptIn && !session.marketingOptedOutAt && Boolean(session.verifiedAt);
}

async function releaseFollowUp(id: string, status: string, lastError: string): Promise<void> {
  await prisma.guestInvoiceFollowUp.update({
    where: { id },
    data: { status, lockUntil: null, lastError },
  });
}

export async function sendDueGuestInvoiceFollowUps(now = new Date()): Promise<{
  candidates: number;
  sent: number;
  skipped: number;
  failed: number;
  errors: string[];
}> {
  const candidates = await prisma.guestInvoiceFollowUp.findMany({
    where: {
      status: { in: ['pending', 'failed', 'sending'] },
      dueAt: { lte: now },
      OR: [{ lockUntil: null }, { lockUntil: { lte: now } }],
    },
    orderBy: [{ dueAt: 'asc' }, { createdAt: 'asc' }],
    take: 100,
  });
  const result = {
    candidates: candidates.length,
    sent: 0,
    skipped: 0,
    failed: 0,
    errors: [] as string[],
  };

  for (const candidate of candidates) {
    const claimed = await prisma.guestInvoiceFollowUp.updateMany({
      where: {
        id: candidate.id,
        sentAt: null,
        status: { in: ['pending', 'failed', 'sending'] },
        OR: [{ lockUntil: null }, { lockUntil: { lte: now } }],
      },
      data: {
        status: 'sending',
        claimedAt: now,
        lockUntil: new Date(now.getTime() + CLAIM_LOCK_MS),
        attemptCount: { increment: 1 },
        lastError: null,
      },
    });
    if (claimed.count !== 1) continue;

    if (!PROMOTIONAL_SENDS_AUTHORIZED) {
      await releaseFollowUp(
        candidate.id,
        'suppressed',
        'Promotional sends are disabled pending owner review and authorization.',
      );
      result.skipped += 1;
      continue;
    }

    const session = await prisma.guestInvoiceSession.findUnique({
      where: { id: candidate.guestInvoiceSessionId },
    });
    if (!session || !isEligible(session)) {
      await releaseFollowUp(
        candidate.id,
        'cancelled',
        'Consent was withdrawn or verification is missing.',
      );
      result.skipped += 1;
      continue;
    }

    if (candidate.step > 1) {
      const previous = await prisma.guestInvoiceFollowUp.findUnique({
        where: {
          guestInvoiceSessionId_step: {
            guestInvoiceSessionId: session.id,
            step: candidate.step - 1,
          },
        },
      });
      if (!previous?.sentAt) {
        await releaseFollowUp(candidate.id, 'pending', 'Waiting for the previous sequence step.');
        result.skipped += 1;
        continue;
      }
    }

    const context = invoiceContext(session.documentSpec);
    if (!context) {
      await releaseFollowUp(candidate.id, 'cancelled', 'Invoice context is missing or invalid.');
      result.skipped += 1;
      continue;
    }

    // Re-check consent immediately before the external send.
    const latestSession = await prisma.guestInvoiceSession.findUnique({
      where: { id: session.id },
    });
    if (!latestSession || !isEligible(latestSession)) {
      await releaseFollowUp(candidate.id, 'cancelled', 'Consent was withdrawn before send.');
      result.skipped += 1;
      continue;
    }

    const unsubscribeUrl = canonicalUrl(
      `api/guest-invoice/unsubscribe?token=${encodeURIComponent(guestInvoiceUnsubscribeToken(latestSession))}`,
    );
    try {
      const email = await sendLoggedEmail({
        to: latestSession.email,
        ...guestInvoiceFollowUpEmail({
          step: candidate.step as GuestInvoiceFollowUpStep,
          ...context,
          unsubscribeUrl,
        }),
      });
      if (!isEmailDeliveryAccepted(email))
        throw new Error('The promotional email was not accepted.');
      await prisma.guestInvoiceFollowUp.update({
        where: { id: candidate.id },
        data: { status: 'sent', sentAt: new Date(), lockUntil: null, lastError: null },
      });
      result.sent += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Promotional email failed.';
      await releaseFollowUp(candidate.id, 'failed', message);
      result.failed += 1;
      result.errors.push(`${candidate.guestInvoiceSessionId}/${candidate.step}: ${message}`);
    }
  }

  return result;
}
