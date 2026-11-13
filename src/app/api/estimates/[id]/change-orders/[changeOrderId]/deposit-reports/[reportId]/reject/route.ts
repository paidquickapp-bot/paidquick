// @polsia:user-owned — authenticated contractor rejection (not received) for change order deposits.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure } from '@/lib/business/api-reliability';
import {
  projectChangeOrderDepositReport,
  rejectChangeOrderDeposit,
} from '@/lib/business/change-order-deposits';
import { requireProAccess } from '@/lib/business/pro-access';
import { changeOrderDepositReportResponseSchema } from '@/lib/contracts/change-order';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; changeOrderId: string; reportId: string }> },
) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const { id, changeOrderId, reportId } = await params;
  let result: Awaited<ReturnType<typeof rejectChangeOrderDeposit>>;
  try {
    result = await rejectChangeOrderDeposit({
      estimateId: id,
      changeOrderId,
      reportId,
      userId: user.id,
    });
  } catch (error) {
    logApiFailure('change-orders.deposit-reject', error);
    return NextResponse.json(
      { error: 'Unable to update this deposit right now.' },
      { status: 503 },
    );
  }
  if (result.kind === 'missing') {
    return NextResponse.json({ error: 'Change order not found.' }, { status: 404 });
  }
  if (result.kind === 'not-found') {
    return NextResponse.json({ error: 'Deposit report not found.' }, { status: 404 });
  }
  if (result.kind === 'conflict') {
    return NextResponse.json(
      { error: 'A confirmed deposit cannot be marked as not received.' },
      { status: 409 },
    );
  }
  return NextResponse.json(
    changeOrderDepositReportResponseSchema.parse({
      report: projectChangeOrderDepositReport(result.report),
    }),
  );
}
