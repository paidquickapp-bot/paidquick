// @polsia:user-owned — Pro hosted-invoice email delivery API.
import 'server-only';

import { NextResponse } from 'next/server';
import {
  InvoiceRecipientChangedError,
  sendHostedInvoice,
  UnresolvedInvoicePaymentInstructionsError,
} from '@/lib/business/hosted-invoice-delivery';
import { requireProAccess } from '@/lib/business/pro-access';
import { TrialUsageError } from '@/lib/business/pro-trial-usage';
import {
  resolveSavedClientRecipient,
  SavedClientRecipientUnavailableError,
} from '@/lib/business/saved-client-recipient';
import {
  hostedInvoiceErrorSchema,
  hostedInvoiceSendPreviewResponseSchema,
  hostedInvoiceSendRequestSchema,
  hostedInvoiceSendResponseSchema,
} from '@/lib/contracts/hosted-invoice';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }

  const { id } = await params;
  const invoice = await prisma.hostedInvoice.findFirst({ where: { id, userId: user.id } });
  if (!invoice) {
    return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  }

  try {
    const recipient = await resolveSavedClientRecipient({
      userId: user.id,
      clientName: invoice.clientName,
      snapshotEmail: invoice.clientEmail,
      savedClientId: invoice.savedClientId,
    });
    return NextResponse.json(
      hostedInvoiceSendPreviewResponseSchema.parse({
        recipientEmail: recipient.email,
        recipientSource: recipient.source,
      }),
    );
  } catch (error) {
    if (error instanceof SavedClientRecipientUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: 'Unable to load the invoice recipient.' }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }

  const { id: invoiceId } = await params;
  const invoice = await prisma.hostedInvoice.findFirst({
    where: { id: invoiceId, userId: user.id },
  });
  if (!invoice) {
    return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Confirm the displayed recipient before sending.' },
      { status: 400 },
    );
  }
  const parsed = hostedInvoiceSendRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Confirm the displayed recipient before sending.' },
      { status: 400 },
    );
  }

  try {
    const {
      hostedUrl,
      portalUrl,
      sentAt,
      invoice: sentInvoice,
    } = await sendHostedInvoice({
      invoiceId: invoice.id,
      userId: user.id,
      confirmedRecipient: parsed.data.confirmedRecipient,
    });

    return NextResponse.json(
      hostedInvoiceSendResponseSchema.parse({
        id: invoice.id,
        hostedUrl,
        clientEmail: sentInvoice.clientEmail,
        invoiceNumber: sentInvoice.invoiceNumber,
        sentAt: sentAt.toISOString(),
        portalUrl,
      }),
    );
  } catch (error) {
    if (error instanceof TrialUsageError) {
      if (error.code === 'email_unverified') {
        return Response.json({ error: error.message, code: error.code }, { status: error.status });
      }
      return NextResponse.json(hostedInvoiceErrorSchema.parse({ error: error.message }), {
        status: error.status,
      });
    }
    if (error instanceof InvoiceRecipientChangedError) {
      return NextResponse.json(
        { error: error.message, recipient: error.recipient },
        { status: 409 },
      );
    }
    if (error instanceof Error && error.name === 'SavedClientRecipientUnavailableError') {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof UnresolvedInvoicePaymentInstructionsError) {
      return NextResponse.json(hostedInvoiceErrorSchema.parse({ error: error.message }), {
        status: 422,
      });
    }
    return NextResponse.json(
      hostedInvoiceErrorSchema.parse({
        error: 'The email could not be delivered. Your hosted invoice is saved so you can retry.',
      }),
      { status: 502 },
    );
  }
}
