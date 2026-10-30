// @polsia:user-owned — public token-scoped invoice payment status API.
import 'server-only';

import { NextResponse } from 'next/server';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import { hostedInvoicePaymentResponseSchema } from '@/lib/contracts/invoice-payments';
import { prisma } from '@/lib/db';
import { documentSpecSchema } from '@/lib/pdf/schema';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: token } = await params;
  const invoice = await prisma.hostedInvoice.findUnique({ where: { token } });
  if (!invoice) return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  const document = documentSpecSchema.safeParse(invoice.documentSpec);
  if (!document.success) {
    return NextResponse.json(
      { error: 'This hosted invoice is no longer available.' },
      { status: 404 },
    );
  }
  const result = (await getHostedInvoiceFinancials(invoice)).payments;
  return NextResponse.json(hostedInvoicePaymentResponseSchema.parse(result));
}
