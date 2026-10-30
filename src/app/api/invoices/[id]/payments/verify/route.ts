// @polsia:user-owned — public delayed verification for one stored invoice payment.
import 'server-only';

import { NextResponse } from 'next/server';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import { applyPaymentSuccess } from '@/lib/business/invoice-payment-reconciliation';
import {
  paymentVerificationRequestSchema,
  paymentVerificationResponseSchema,
} from '@/lib/contracts/invoice-payments';
import { prisma } from '@/lib/db';
import { verifyCheckoutSession } from '@/lib/stripe-billing/client';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: token } = await params;
  const invoice = await prisma.hostedInvoice.findUnique({ where: { token } });
  if (!invoice) return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a valid JSON body.' }, { status: 400 });
  }
  const parsed = paymentVerificationRequestSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: 'A payment session is required.' }, { status: 400 });
  const sessionId = parsed.data.sessionId;

  const payment = await prisma.invoicePayment.findFirst({
    where: { invoiceId: invoice.id, providerSessionId: sessionId },
  });
  if (!payment) return NextResponse.json({ error: 'Payment session not found.' }, { status: 404 });

  try {
    if (payment.status !== 'succeeded') {
      const verification = await verifyCheckoutSession({ sessionId });
      if (!verification.verified) {
        const summary = (await getHostedInvoiceFinancials(invoice)).payments;
        return NextResponse.json(
          paymentVerificationResponseSchema.parse({
            status: 'pending',
            paymentId: payment.id,
            summary: summary.summary,
          }),
        );
      }
      await applyPaymentSuccess({
        sessionId,
        grossAmountUsd: verification.payment?.gross_amount_usd,
      });
    }
    const summary = (await getHostedInvoiceFinancials(invoice)).payments;
    return NextResponse.json(
      paymentVerificationResponseSchema.parse({
        status: 'succeeded',
        paymentId: payment.id,
        summary: summary.summary,
      }),
    );
  } catch {
    return NextResponse.json(
      { error: 'Payment verification is temporarily unavailable.' },
      { status: 503 },
    );
  }
}
