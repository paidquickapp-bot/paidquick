// @polsia:user-owned — owner turns on the read-only invoice link to share from their own phone.
import 'server-only';

import { NextResponse } from 'next/server';
import { canonicalUrl, hostedInvoicePath } from '@/lib/business/canonical-url';
import { requireAccountAccess } from '@/lib/business/pro-access';
import { invoiceShareResponseSchema } from '@/lib/contracts/hosted-invoice';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * Free account option (c), Dec 16, 2026: the owner shares the link themselves (Share sheet,
 * text, their own email app); PaidQuick sends nothing. The link page is read-only unless the
 * owner has Pro. Marking it shared lets the public page open it and the list show its status.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user: Awaited<ReturnType<typeof requireAccountAccess>>['user'];
  try {
    ({ user } = await requireAccountAccess(request));
  } catch (response) {
    return response as Response;
  }

  const { id } = await params;
  const invoice = await prisma.hostedInvoice.findFirst({ where: { id, userId: user.id } });
  if (!invoice) {
    return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  }

  let sharedAt = invoice.sentAt;
  if (!sharedAt) {
    sharedAt = new Date();
    await prisma.hostedInvoice.updateMany({
      where: { id: invoice.id, sentAt: null },
      data: { sentAt: sharedAt },
    });
  }

  return NextResponse.json(
    invoiceShareResponseSchema.parse({
      hostedUrl: canonicalUrl(hostedInvoicePath(invoice.token)),
      pdfUrl: canonicalUrl(hostedInvoicePath(invoice.token, 'pdf')),
      sharedAt: sharedAt.toISOString(),
    }),
  );
}
