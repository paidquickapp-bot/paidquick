// @polsia:user-owned — authenticated freelancer confirmation for estimate deposits.
import 'server-only';

import { NextResponse } from 'next/server';
import { confirmEstimateDeposit } from '@/lib/business/estimate-deposits';
import { requireProAccess } from '@/lib/business/pro-access';
import { estimateDepositReportResponseSchema } from '@/lib/contracts/estimate';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; reportId: string }> },
) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }
  const { id, reportId } = await params;
  const result = await confirmEstimateDeposit({ estimateId: id, reportId, userId: user.id });
  if (result.kind === 'missing') {
    return NextResponse.json({ error: 'Estimate not found.' }, { status: 404 });
  }
  if (result.kind === 'not-found') {
    return NextResponse.json({ error: 'Deposit report not found.' }, { status: 404 });
  }
  if (result.kind === 'conflict') {
    return NextResponse.json(
      { error: 'This deposit report is invalid and cannot be confirmed.' },
      { status: 409 },
    );
  }
  return NextResponse.json(
    estimateDepositReportResponseSchema.parse({
      report: {
        id: result.report.id,
        estimateId: result.report.estimateId,
        reportedAmountCents: result.report.reportedAmountCents,
        method: result.report.method,
        note: result.report.note,
        status: 'confirmed',
        reportedAt: result.report.reportedAt.toISOString(),
        confirmedAt: result.report.confirmedAt?.toISOString() ?? null,
      },
    }),
  );
}
