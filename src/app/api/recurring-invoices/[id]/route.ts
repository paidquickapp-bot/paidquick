// @polsia:user-owned — recurring retainer schedule actions API.
import 'server-only';

import { NextResponse } from 'next/server';
import { requireProAccess } from '@/lib/business/pro-access';
import { updateRecurringInvoiceAction } from '@/lib/business/recurring-invoices';
import {
  recurringInvoiceActionSchema,
  recurringInvoiceMutationResponseSchema,
} from '@/lib/contracts/recurring-invoice';
import { requireAuth } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a valid JSON body.' }, { status: 400 });
  }
  const parsed = recurringInvoiceActionSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: 'Choose pause, resume, or stop.' }, { status: 400 });

  let user: Awaited<ReturnType<typeof requireAuth>>;
  try {
    user =
      parsed.data.action === 'resume'
        ? await requireProAccess(request)
        : await requireAuth(request);
  } catch (response) {
    return response as Response;
  }
  const { id } = await params;
  try {
    const result = await updateRecurringInvoiceAction({
      id,
      userId: user.id,
      action: parsed.data.action,
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(recurringInvoiceMutationResponseSchema.parse({ item: result.item }));
  } catch {
    return NextResponse.json(
      { error: 'Unable to update this recurring retainer.' },
      { status: 500 },
    );
  }
}
