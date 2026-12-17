// @polsia:user-owned — public token-scoped hosted checkout creation API.
import 'server-only';

import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { canonicalUrl, hostedInvoicePath } from '@/lib/business/canonical-url';
import { normalizeClientEmail } from '@/lib/business/client-portal';
import { isFreePlanInvoice } from '@/lib/business/free-account';
import {
  getHostedInvoiceFinancials,
  requestedPaymentAmount,
} from '@/lib/business/hosted-invoice-financials';
import { getInvoiceCurrency } from '@/lib/business/invoice-currency';
import {
  calculateAvailableBalance,
  centsToUsd,
  validatePaymentAmount,
} from '@/lib/business/invoice-payments';
import { ownerHasProAccess } from '@/lib/business/pro-access';
import {
  resolveSavedClientRecipient,
  SavedClientRecipientUnavailableError,
} from '@/lib/business/saved-client-recipient';
import {
  paymentSessionRequestSchema,
  paymentSessionResponseSchema,
} from '@/lib/contracts/invoice-payments';
import { prisma } from '@/lib/db';
import { documentSpecSchema } from '@/lib/pdf/schema';
import { createCheckoutSession } from '@/lib/stripe-billing/client';

export const dynamic = 'force-dynamic';

function isSerializationConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2034';
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: token } = await params;
  const invoice = await prisma.hostedInvoice.findUnique({ where: { token } });
  if (!invoice) return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  // Pay buttons and "I've paid" reports are Pro; a free account's invoice link is read-only.
  if (isFreePlanInvoice(invoice.sourceDraft) && !(await ownerHasProAccess(invoice.userId))) {
    return NextResponse.json(
      { error: 'Online payment is not available for this invoice.' },
      { status: 403 },
    );
  }
  let recipient: Awaited<ReturnType<typeof resolveSavedClientRecipient>>;
  try {
    recipient = await resolveSavedClientRecipient({
      userId: invoice.userId,
      clientName: invoice.clientName,
      snapshotEmail: invoice.clientEmail,
      savedClientId: invoice.savedClientId,
    });
  } catch (error) {
    if (error instanceof SavedClientRecipientUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: 'Unable to resolve the invoice recipient.' },
      { status: 500 },
    );
  }
  if (
    invoice.clientEmail !== recipient.email ||
    invoice.savedClientId !== recipient.savedClientId
  ) {
    await prisma.hostedInvoice.update({
      where: { id: invoice.id },
      data: { clientEmail: recipient.email, savedClientId: recipient.savedClientId },
    });
  }

  const document = documentSpecSchema.safeParse(invoice.documentSpec);
  if (!document.success) {
    return NextResponse.json(
      { error: 'This hosted invoice is no longer available.' },
      { status: 404 },
    );
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a valid JSON body.' }, { status: 400 });
  }
  const parsed = paymentSessionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid payment request.' },
      { status: 400 },
    );
  }

  if (getInvoiceCurrency(invoice.sourceDraft) !== 'USD') {
    return NextResponse.json(
      { error: 'Online checkout is currently available only for USD invoices.' },
      { status: 400 },
    );
  }

  const financials = await getHostedInvoiceFinancials(invoice);
  const current = financials.payments;
  if (current.report?.status === 'reported') {
    return NextResponse.json(
      { error: 'Payment has already been reported and is awaiting freelancer confirmation.' },
      { status: 409 },
    );
  }
  const amountCents =
    parsed.data.mode === 'full'
      ? calculateAvailableBalance(
          current.summary.totalCents,
          current.summary.paidCents,
          current.summary.pendingCents,
        )
      : (parsed.data.amountCents ??
        requestedPaymentAmount(
          financials.paymentRequest,
          calculateAvailableBalance(
            current.summary.totalCents,
            current.summary.paidCents,
            current.summary.pendingCents,
          ),
        ));
  if (!amountCents) {
    return NextResponse.json(
      { error: 'There is no balance available for checkout.' },
      { status: 400 },
    );
  }
  const paymentError = validatePaymentAmount(
    amountCents,
    current.summary.totalCents,
    current.summary.paidCents,
    current.summary.pendingCents,
  );
  if (paymentError) return NextResponse.json({ error: paymentError }, { status: 400 });

  let returnUrl = canonicalUrl(hostedInvoicePath(invoice.token));
  if (parsed.data.portalToken) {
    const portal = await prisma.clientPortal.findFirst({
      where: { token: parsed.data.portalToken, userId: invoice.userId },
    });
    if (!portal || portal.clientEmail !== normalizeClientEmail(recipient.email)) {
      return NextResponse.json(
        { error: 'This portal link cannot pay this invoice.' },
        { status: 400 },
      );
    }
    returnUrl = canonicalUrl(
      `/portal/${portal.token}?payment=success&invoice=${encodeURIComponent(invoice.token)}&session_id={CHECKOUT_SESSION_ID}`,
    );
  }

  const owner = await prisma.user.findUnique({
    where: { id: invoice.userId },
    select: { email: true },
  });
  if (!owner) return NextResponse.json({ error: 'Invoice owner is unavailable.' }, { status: 404 });

  let payment: Awaited<ReturnType<typeof prisma.invoicePayment.create>> | null | undefined;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      payment = await prisma.$transaction(
        async (transaction) => {
          const activeReport = await transaction.invoicePaymentReport.findFirst({
            where: { invoiceId: invoice.id, status: 'reported' },
            select: { id: true },
          });
          if (activeReport) return null;
          return transaction.invoicePayment.create({
            data: {
              invoiceId: invoice.id,
              userId: invoice.userId,
              ownerEmail: owner.email,
              clientEmail: recipient.email,
              providerSessionId: `pending-${randomUUID()}`,
              amountCents,
              mode: parsed.data.mode,
            },
          });
        },
        { isolationLevel: 'Serializable' },
      );
      break;
    } catch (error) {
      if (!isSerializationConflict(error) || attempt === 2) throw error;
    }
  }
  if (!payment) {
    return NextResponse.json(
      { error: 'Payment has already been reported and is awaiting freelancer confirmation.' },
      { status: 409 },
    );
  }

  try {
    const checkout = await createCheckoutSession({
      amountUsd: centsToUsd(amountCents),
      name: `PaidQuick invoice ${invoice.invoiceNumber}`,
      description: `Payment for invoice ${invoice.invoiceNumber}`,
      customerEmail: recipient.email,
      clientReferenceId: payment.id,
      metadata: { invoiceId: invoice.id, paymentId: payment.id },
      successUrl: returnUrl,
      cancelUrl: `${returnUrl.split('?')[0]}?payment=cancelled`,
      submitType: 'pay',
    });
    await prisma.invoicePayment.update({
      where: { id: payment.id },
      data: { providerSessionId: checkout.stripeSessionId },
    });
    return NextResponse.json(
      paymentSessionResponseSchema.parse({
        checkoutUrl: checkout.url,
        sessionReference: checkout.stripeSessionId,
        amountCents,
        status: 'pending',
      }),
      { status: 201 },
    );
  } catch {
    await prisma.invoicePayment.update({
      where: { id: payment.id },
      data: { status: 'failed' },
    });
    return NextResponse.json(
      { error: 'Online checkout is unavailable right now.' },
      { status: 503 },
    );
  }
}
