// @polsia:user-owned — admin-only management boundary for report exclusions.

import 'server-only';

import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import {
  addReportEmailExclusion,
  listReportEmailExclusions,
  removeReportEmailExclusion,
} from '@/lib/business/report-exclusions';
import {
  reportExclusionListSchema,
  reportExclusionMutationResponseSchema,
  reportExclusionMutationSchema,
  reportExclusionRemovalResponseSchema,
} from '@/lib/contracts/report-exclusions';

async function adminResponse() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (session.user.role !== 'admin')
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  return null;
}

export async function GET() {
  const denial = await adminResponse();
  if (denial) return denial;
  try {
    return NextResponse.json(
      reportExclusionListSchema.parse({ items: await listReportEmailExclusions() }),
    );
  } catch {
    return NextResponse.json({ error: 'Unable to load report exclusions.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const denial = await adminResponse();
  if (denial) return denial;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errors: { email: 'Send a valid JSON body.' } }, { status: 400 });
  }
  const parsed = reportExclusionMutationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { errors: { email: 'Enter an email address or *@example.invalid.' } },
      { status: 400 },
    );
  }
  try {
    const item = await addReportEmailExclusion(parsed.data.email);
    return NextResponse.json(reportExclusionMutationResponseSchema.parse({ item }), {
      status: 201,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to add this report exclusion.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const denial = await adminResponse();
  if (denial) return denial;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errors: { email: 'Send a valid JSON body.' } }, { status: 400 });
  }
  const parsed = reportExclusionMutationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { errors: { email: 'Choose a valid exclusion entry.' } },
      { status: 400 },
    );
  }
  try {
    const removed = await removeReportEmailExclusion(parsed.data.email);
    if (!removed) return NextResponse.json({ error: 'Exclusion was not found.' }, { status: 404 });
    return NextResponse.json(
      reportExclusionRemovalResponseSchema.parse({ removed: true, ...removed }),
    );
  } catch {
    return NextResponse.json({ error: 'Unable to remove this report exclusion.' }, { status: 500 });
  }
}
