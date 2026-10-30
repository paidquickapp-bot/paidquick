// @polsia:user-owned — Pro freelancer offline payment settings API.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure, withTransientDatabaseRetry } from '@/lib/business/api-reliability';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  paymentSettingsResponseSchema,
  paymentSettingsUpdateSchema,
} from '@/lib/contracts/invoice-payments';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }

  try {
    const settings = await withTransientDatabaseRetry(() =>
      prisma.invoicePaymentSettings.findUnique({ where: { userId: user.id } }),
    );
    return NextResponse.json(
      paymentSettingsResponseSchema.parse({
        stripePaymentLink: settings?.stripePaymentLink ?? null,
        zelle: settings?.zelle ?? null,
        venmo: settings?.venmo ?? null,
        paypal: settings?.paypal ?? null,
        cashApp: settings?.cashApp ?? null,
        squarePaymentLink: settings?.squarePaymentLink ?? null,
        bankTransfer: settings?.bankTransfer ?? null,
        check: settings?.check ?? null,
      }),
    );
  } catch (error) {
    logApiFailure('payment-settings.get', error);
    return NextResponse.json({ error: 'Unable to load payment settings.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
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
  const parsed = paymentSettingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        errors: Object.fromEntries(
          parsed.error.issues.map((issue) => [issue.path.join('.'), issue.message]),
        ),
      },
      { status: 400 },
    );
  }

  try {
    const settings = await withTransientDatabaseRetry(() =>
      prisma.invoicePaymentSettings.upsert({
        where: { userId: user.id },
        create: { userId: user.id, ...parsed.data },
        update: parsed.data,
      }),
    );
    return NextResponse.json(paymentSettingsResponseSchema.parse(settings));
  } catch (error) {
    logApiFailure('payment-settings.put', error);
    return NextResponse.json({ error: 'Unable to save payment settings.' }, { status: 500 });
  }
}
