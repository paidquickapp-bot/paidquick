// @polsia:user-owned — private owner-scoped invoice branding API.

import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure, withTransientDatabaseRetry } from '@/lib/business/api-reliability';
import { DEFAULT_PRO_HIDE_PAIDQUICK_FOOTER } from '@/lib/business/invoice-attribution';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  invoiceBrandingResponseSchema,
  invoiceBrandingUpdateSchema,
} from '@/lib/contracts/invoice-branding';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

function validationErrors(error: {
  issues: Array<{ path: Array<string | number>; message: string }>;
}) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path.join('.') || 'form';
    if (!errors[field]) errors[field] = issue.message;
  }
  return errors;
}

async function getProUser(request: Request) {
  try {
    return { user: await requireProAccess(request) };
  } catch (response) {
    return { response: response as Response };
  }
}

export async function GET(request: Request) {
  const access = await getProUser(request);
  if (access.response) return access.response;

  try {
    const settings = await withTransientDatabaseRetry(() =>
      prisma.invoiceBrandingSettings.findUnique({
        where: { userId: access.user.id },
      }),
    );
    return NextResponse.json(
      invoiceBrandingResponseSchema.parse({
        invoiceAccentColor: settings?.invoiceAccentColor ?? null,
        logoDataUrl: settings?.logoDataUrl ?? null,
        hidePaidQuickFooter: settings?.hidePaidQuickFooter ?? DEFAULT_PRO_HIDE_PAIDQUICK_FOOTER,
      }),
    );
  } catch (error) {
    logApiFailure('invoice-branding.get', error);
    return NextResponse.json(
      { error: 'Unable to load invoice branding settings.' },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  const access = await getProUser(request);
  if (access.response) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errors: { form: 'Send a valid JSON body.' } }, { status: 400 });
  }

  const parsed = invoiceBrandingUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: validationErrors(parsed.error) }, { status: 400 });
  }

  try {
    const settings = await withTransientDatabaseRetry(() =>
      prisma.invoiceBrandingSettings.upsert({
        where: { userId: access.user.id },
        create: {
          userId: access.user.id,
          invoiceAccentColor: parsed.data.invoiceAccentColor,
          logoDataUrl: parsed.data.logoDataUrl,
          hidePaidQuickFooter: parsed.data.hidePaidQuickFooter,
        },
        update: {
          invoiceAccentColor: parsed.data.invoiceAccentColor,
          logoDataUrl: parsed.data.logoDataUrl,
          hidePaidQuickFooter: parsed.data.hidePaidQuickFooter,
        },
      }),
    );
    return NextResponse.json(
      invoiceBrandingResponseSchema.parse({
        invoiceAccentColor: settings.invoiceAccentColor,
        logoDataUrl: settings.logoDataUrl,
        hidePaidQuickFooter: settings.hidePaidQuickFooter,
      }),
    );
  } catch (error) {
    logApiFailure('invoice-branding.put', error);
    return NextResponse.json(
      { error: 'Unable to save invoice branding settings.' },
      { status: 500 },
    );
  }
}
