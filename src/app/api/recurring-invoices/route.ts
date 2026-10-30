// @polsia:user-owned — authenticated recurring retainer schedule API.
import 'server-only';

import { NextResponse } from 'next/server';
import { requireProAccess } from '@/lib/business/pro-access';
import { createRecurringInvoice, listRecurringInvoices } from '@/lib/business/recurring-invoices';
import {
  recurringInvoiceListResponseSchema,
  recurringInvoiceMutationResponseSchema,
} from '@/lib/contracts/recurring-invoice';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  try {
    return NextResponse.json(
      recurringInvoiceListResponseSchema.parse(await listRecurringInvoices(user.id)),
    );
  } catch {
    return NextResponse.json(
      { error: 'Unable to load recurring retainer schedules.' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errors: { form: 'Send a valid JSON body.' } }, { status: 400 });
  }
  try {
    const result = await createRecurringInvoice(user, body);
    if (!result.ok) return NextResponse.json({ errors: result.errors }, { status: 400 });
    return NextResponse.json(recurringInvoiceMutationResponseSchema.parse({ item: result.item }), {
      status: 201,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to create this recurring retainer.' },
      { status: 500 },
    );
  }
}
