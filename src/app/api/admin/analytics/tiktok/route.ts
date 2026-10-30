// @polsia:user-owned — private admin TikTok campaign analytics boundary.

import 'server-only';

import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { reportDateRangeSchema } from '@/lib/business/report-range';
import { getTikTokCampaignReport } from '@/lib/business/tiktok-campaign-report';

export async function GET(
  request: Request = new Request('https://paidquick.test/api/admin/analytics/tiktok'),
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

    return Response.json(await getTikTokCampaignReport(query.data));
  } catch {
    return Response.json({ error: 'Could not load TikTok campaign analytics' }, { status: 500 });
  }
}
