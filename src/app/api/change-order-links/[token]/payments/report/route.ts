// @polsia:user-owned — public direct-payment change order deposit report API.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure } from '@/lib/business/api-reliability';
import {
  projectChangeOrderDepositReport,
  reportChangeOrderDeposit,
} from '@/lib/business/change-order-deposits';
import {
  changeOrderDepositReportRequestSchema,
  changeOrderDepositReportResponseSchema,
} from '@/lib/contracts/change-order';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a valid JSON body.' }, { status: 400 });
  }
  const parsed = changeOrderDepositReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        errors: Object.fromEntries(
          parsed.error.issues.map((issue) => [issue.path.join('.') || 'form', issue.message]),
        ),
      },
      { status: 400 },
    );
  }

  let result: Awaited<ReturnType<typeof reportChangeOrderDeposit>>;
  try {
    result = await reportChangeOrderDeposit({ token, ...parsed.data });
  } catch (error) {
    logApiFailure('change-order-links.deposit-report', error);
    return NextResponse.json({ error: 'Unable to record this deposit report.' }, { status: 503 });
  }
  if (result.kind === 'missing')
    return NextResponse.json({ error: result.message }, { status: 404 });
  if (result.kind === 'conflict' || result.kind === 'invalid-amount') {
    return NextResponse.json({ error: result.message }, { status: 409 });
  }
  if (result.kind === 'invalid-method') {
    return NextResponse.json({ error: result.message }, { status: 400 });
  }
  if (result.kind !== 'created' && result.kind !== 'existing') {
    return NextResponse.json({ error: 'Unable to record this deposit report.' }, { status: 503 });
  }
  return NextResponse.json(
    changeOrderDepositReportResponseSchema.parse({
      report: projectChangeOrderDepositReport(result.report),
    }),
    { status: result.kind === 'created' ? 201 : 200 },
  );
}
