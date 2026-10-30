// @polsia:user-owned — retryable owner alert for newly verified guest invoice emails.

import 'server-only';

import { sendOwnerLeadAlert } from '@/lib/business/owner-lead-alert';
import { prisma } from '@/lib/db';

export async function sendGuestInvoiceOwnerAlert(sessionId: string): Promise<void> {
  const session = await prisma.guestInvoiceSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      email: true,
      verifiedAt: true,
      marketingOptIn: true,
      marketingOptedOutAt: true,
      ownerAlertSentAt: true,
    },
  });
  if (!session?.verifiedAt || session.ownerAlertSentAt) return;

  const claimedAt = new Date();
  const claimed = await prisma.guestInvoiceSession.updateMany({
    where: { id: session.id, ownerAlertSentAt: null },
    data: { ownerAlertSentAt: claimedAt },
  });
  if (claimed.count !== 1) return;

  try {
    await sendOwnerLeadAlert({
      email: session.email,
      occurredAt: session.verifiedAt,
      status: 'guest',
      marketingOptIn: session.marketingOptIn,
      marketingOptedOutAt: session.marketingOptedOutAt,
    });
  } catch (error) {
    await prisma.guestInvoiceSession
      .updateMany({
        where: { id: session.id, ownerAlertSentAt: claimedAt },
        data: { ownerAlertSentAt: null },
      })
      .catch(() => undefined);
    throw error;
  }
}
