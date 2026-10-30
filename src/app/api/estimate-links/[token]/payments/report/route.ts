// @polsia:user-owned — public direct-payment estimate deposit report API.
import 'server-only';

import { NextResponse } from 'next/server';
import { getEstimateDepositPayment, reportEstimateDeposit } from '@/lib/business/estimate-deposits';
import {
  estimateDepositReportRequestSchema,
  estimateDepositReportResponseSchema,
} from '@/lib/contracts/estimate';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const estimate = await prisma.estimate.findUnique({ where: { token } });
  if (!estimate || !estimate.sentAt) {
    return NextResponse.json({ error: 'Estimate not found.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a valid JSON body.' }, { status: 400 });
  }
  const parsed = estimateDepositReportRequestSchema.safeParse(body);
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

  const result = await reportEstimateDeposit({ token, ...parsed.data });
  if (result.kind === 'missing')
    return NextResponse.json({ error: result.message }, { status: 404 });
  if (result.kind === 'conflict' || result.kind === 'invalid-amount') {
    return NextResponse.json({ error: result.message }, { status: 409 });
  }
  if (result.kind === 'invalid-method') {
    return NextResponse.json({ error: result.message }, { status: 400 });
  }
  if (result.kind === 'error') {
    return NextResponse.json({ error: 'Unable to record this deposit report.' }, { status: 503 });
  }

  const payment = await getEstimateDepositPayment(estimate);
  if (!payment.report) {
    return NextResponse.json({ error: 'The deposit report could not be loaded.' }, { status: 500 });
  }
  return NextResponse.json(estimateDepositReportResponseSchema.parse({ report: payment.report }), {
    status: result.kind === 'created' ? 201 : 200,
  });
}
