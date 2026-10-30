// @polsia:user-owned — Pro income tax preference data boundary.
import 'server-only';

import { NextResponse } from 'next/server';
import { requireProAccess } from '@/lib/business/pro-access';
import { incomeSettingsResponseSchema, incomeSettingsUpdateSchema } from '@/lib/contracts/income';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a valid JSON body.' }, { status: 400 });
  }
  const parsed = incomeSettingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Tax rate must be an integer from 0% through 100%.' },
      { status: 400 },
    );
  }

  try {
    const settings = await prisma.incomeTaxSettings.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ratePercent: parsed.data.taxRatePercent },
      update: { ratePercent: parsed.data.taxRatePercent },
      select: { ratePercent: true },
    });
    return NextResponse.json(
      incomeSettingsResponseSchema.parse({ taxRatePercent: settings.ratePercent }),
    );
  } catch {
    return NextResponse.json(
      { error: 'Tax settings are temporarily unavailable.' },
      { status: 503 },
    );
  }
}
