// @polsia:user-owned — retryable verified anonymous invoice PDF delivery API.
import 'server-only';

import { NextResponse } from 'next/server';
import { deliverGuestInvoicePdf } from '@/lib/business/guest-invoice-pdf-delivery';
import {
  guestInvoiceDeliveryRequestSchema,
  guestInvoiceDeliveryResponseSchema,
} from '@/lib/contracts/guest-invoice';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Verify your email before sending the PDF.' },
      { status: 400 },
    );
  }

  const parsed = guestInvoiceDeliveryRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Verify your email before sending the PDF.' },
      { status: 400 },
    );
  }

  const result = await deliverGuestInvoicePdf(parsed.data.token);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, ...(result.code ? { code: result.code } : {}) },
      { status: result.status },
    );
  }

  return NextResponse.json(
    guestInvoiceDeliveryResponseSchema.parse({
      status: 'sent',
      email: result.email,
    }),
  );
}
