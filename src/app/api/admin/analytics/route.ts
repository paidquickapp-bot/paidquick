// @polsia:user-owned — private admin analytics read boundary.

import 'server-only';

import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { getProductEventReport } from '@/lib/business/product-events';
import { reportDateRangeSchema } from '@/lib/business/report-range';

export async function GET(
  request: Request = new Request('https://paidquick.test/api/admin/analytics'),
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const url = new URL(request.url);
    const query = reportDateRangeSchema.safeParse({
      start: url.searchParams.get('start') ?? undefined,
      end: url.searchParams.get('end') ?? undefined,
    });
    if (!query.success) return Response.json({ error: 'Invalid UTC date range.' }, { status: 400 });

    const report = await getProductEventReport(query.data);
    return Response.json(report);
  } catch {
    return Response.json({ error: 'Could not load analytics' }, { status: 500 });
  }
}
