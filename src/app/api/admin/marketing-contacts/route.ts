// @polsia:user-owned — admin-only consent-filtered CSV export boundary.

import 'server-only';

import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getMarketingContactExport } from '@/lib/business/marketing-contact-export';
import { reportDateRangeSchema } from '@/lib/business/report-range';
import { marketingContactExportSchema } from '@/lib/contracts/marketing-contact-export';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const url = new URL(request.url);
  const query = reportDateRangeSchema.safeParse({
    start: url.searchParams.get('start') ?? undefined,
    end: url.searchParams.get('end') ?? undefined,
  });
  if (!query.success)
    return NextResponse.json({ error: 'Invalid UTC date range.' }, { status: 400 });

  try {
    return NextResponse.json(
      marketingContactExportSchema.parse(await getMarketingContactExport(query.data)),
    );
  } catch {
    return NextResponse.json(
      { error: 'Could not create the marketing contact export.' },
      { status: 500 },
    );
  }
}
