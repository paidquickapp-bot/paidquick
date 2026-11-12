// @polsia:user-owned — Pro change orders on an accepted estimate: list and create.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure } from '@/lib/business/api-reliability';
import { createChangeOrder, listChangeOrders } from '@/lib/business/change-order-delivery';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  changeOrderCreateRequestSchema,
  changeOrderListResponseSchema,
  changeOrderMutationResponseSchema,
} from '@/lib/contracts/change-order';

export const dynamic = 'force-dynamic';

function validationErrors(error: {
  issues: Array<{ path: Array<string | number | symbol>; message: string }>;
}) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path.map(String).join('.') || 'form';
    if (!errors[field]) errors[field] = issue.message;
  }
  return errors;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const { id } = await params;
  try {
    const result = await listChangeOrders({ estimateId: id, userId: user.id });
    if (result.kind === 'missing')
      return NextResponse.json({ error: 'Estimate not found.' }, { status: 404 });
    return NextResponse.json(changeOrderListResponseSchema.parse(result.response));
  } catch (error) {
    logApiFailure('change-orders.list', error);
    return NextResponse.json({ error: 'Unable to load change orders.' }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const body = await request.json().catch(() => null);
  const parsed = changeOrderCreateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: validationErrors(parsed.error) }, { status: 400 });
  }
  const { id } = await params;
  try {
    const result = await createChangeOrder({
      estimateId: id,
      userId: user.id,
      request: parsed.data,
    });
    if (result.kind === 'missing')
      return NextResponse.json({ error: 'Estimate not found.' }, { status: 404 });
    if (result.kind === 'conflict')
      return NextResponse.json(
        { error: 'Change orders can only be added to an approved estimate that is not invoiced.' },
        { status: 409 },
      );
    if (result.kind === 'invalid')
      return NextResponse.json({ errors: { lines: result.message } }, { status: 400 });
    return NextResponse.json(changeOrderMutationResponseSchema.parse({ item: result.item }), {
      status: 201,
    });
  } catch (error) {
    logApiFailure('change-orders.create', error);
    return NextResponse.json({ error: 'Unable to save this change order.' }, { status: 500 });
  }
}
