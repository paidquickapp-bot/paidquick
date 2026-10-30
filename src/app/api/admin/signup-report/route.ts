// @polsia:user-owned — private admin signup report read boundary.

import 'server-only';

import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getSignupReport } from '@/lib/business/signup-report';
import { signupReportQuerySchema, signupReportSchema } from '@/lib/contracts/signup-report';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.user.role !== 'admin')
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const url = new URL(request.url);
  const query = signupReportQuerySchema.safeParse({
    page: url.searchParams.get('page') ?? undefined,
    start: url.searchParams.get('start') ?? undefined,
    end: url.searchParams.get('end') ?? undefined,
  });
  if (!query.success) {
    return NextResponse.json(
      { error: 'Invalid UTC date range or report pagination.' },
      { status: 400 },
    );
  }

  try {
    return NextResponse.json(signupReportSchema.parse(await getSignupReport(query.data)));
  } catch {
    return NextResponse.json({ error: 'Could not load the signup report.' }, { status: 500 });
  }
}
