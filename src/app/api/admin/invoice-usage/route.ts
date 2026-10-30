// @polsia:user-owned — private admin invoice PDF usage report API.

import 'server-only';

import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getInvoiceUsageReport } from '@/lib/business/invoice-usage-report';
import { reportDateRangeSchema } from '@/lib/business/report-range';
import { invoiceUsageReportSchema } from '@/lib/contracts/invoice-usage-report';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request = new Request('https://paidquick.test/api/admin/invoice-usage'),
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const url = new URL(request.url);
    const query = reportDateRangeSchema.safeParse({
      start: url.searchParams.get('start') ?? undefined,
      end: url.searchParams.get('end') ?? undefined,
    });
    if (!query.success) {
      return NextResponse.json({ error: 'Invalid UTC date range.' }, { status: 400 });
    }
    return NextResponse.json(
      invoiceUsageReportSchema.parse(await getInvoiceUsageReport(query.data)),
    );
  } catch {
    return NextResponse.json({ error: 'Could not load invoice PDF usage.' }, { status: 500 });
  }
}
