// @polsia:user-owned — cached, fail-safe public count of invoices made with PaidQuick.
import 'server-only';

import { unstable_cache } from 'next/cache';
import { publicInvoiceCountToShow } from '@/lib/business/invoice-count-display';

/**
 * Invoices made = Pro hosted invoices (one row each) + free-editor PDF downloads.
 *
 * Free editor downloads are recorded by the browser as `pdf_downloaded` product events and always
 * carry a visitor id. Server-side PDF re-downloads of hosted invoices record the same event without
 * a visitor id, so `visitorId: { not: null }` keeps those from being counted twice. QA accounts,
 * test traffic and bots are excluded.
 *
 * The database client is imported lazily so that even a client that fails to load leaves the
 * marketing pages rendering (the count simply disappears).
 */
async function countInvoicesMade(): Promise<number> {
  const { prisma } = await import('@/lib/db');
  const qaUsers = await prisma.qaUserAccount.findMany({ select: { userId: true } });
  const qaUserIds = qaUsers.map((row: { userId: string }) => row.userId);
  const [hostedInvoices, editorPdfs] = await Promise.all([
    prisma.hostedInvoice.count(
      qaUserIds.length > 0 ? { where: { userId: { notIn: qaUserIds } } } : undefined,
    ),
    prisma.productEvent.count({
      where: {
        eventName: 'pdf_downloaded',
        visitorId: { not: null },
        isTestTraffic: false,
        isBotTraffic: false,
      },
    }),
  ]);
  return hostedInvoices + editorPdfs;
}

const cachedInvoicesMade = unstable_cache(countInvoicesMade, ['public-invoices-made-count-v1'], {
  revalidate: 3600,
});

/**
 * The number to show publicly, or null. Never throws: any database or cache failure, or a count
 * under the display minimum, renders nothing.
 */
export async function getPublicInvoiceCount(): Promise<number | null> {
  try {
    return publicInvoiceCountToShow(await cachedInvoicesMade());
  } catch {
    return null;
  }
}
