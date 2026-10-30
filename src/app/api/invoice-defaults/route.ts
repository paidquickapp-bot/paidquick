// @polsia:user-owned — Pro invoice defaults API.
import 'server-only';

import { NextResponse } from 'next/server';
import { logApiFailure, withTransientDatabaseRetry } from '@/lib/business/api-reliability';
import {
  formatInvoiceNumber,
  nextUnusedInvoiceSequence,
  normalizeInvoiceDefaults,
} from '@/lib/business/invoice-defaults';
import {
  invoiceDefaultsResponseSchema,
  invoiceDefaultsUpdateSchema,
} from '@/lib/contracts/invoice-defaults';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/require-auth';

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

async function getAuthenticatedUser(request: Request) {
  try {
    return { user: await requireAuth(request) };
  } catch (response) {
    return { response: response as Response };
  }
}

async function loadDefaults(userId: string) {
  return withTransientDatabaseRetry(async () => {
    const row = await prisma.invoiceDefaults.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
    const defaults = normalizeInvoiceDefaults(row);
    const [invoices, estimates] = await Promise.all([
      prisma.hostedInvoice.findMany({
        where: { userId },
        select: { invoiceNumber: true },
      }),
      prisma.estimate.findMany({
        where: { userId },
        select: { estimateNumber: true },
      }),
    ]);
    const nextSequence = nextUnusedInvoiceSequence(
      defaults.numberPrefix,
      invoices.map((invoice) => invoice.invoiceNumber),
      defaults.nextSequence,
    );
    const estimateNextSequence = nextUnusedInvoiceSequence(
      defaults.estimateNumberPrefix,
      estimates.map((estimate) => estimate.estimateNumber),
      defaults.estimateNextSequence,
    );
    const normalized = normalizeInvoiceDefaults({
      ...defaults,
      nextSequence,
      estimateNextSequence,
    });
    if (
      normalized.nextSequence !== row.nextSequence ||
      normalized.numberPrefix !== row.numberPrefix ||
      normalized.estimateNumberPrefix !== row.estimateNumberPrefix ||
      normalized.estimateNextSequence !== row.estimateNextSequence
    ) {
      await prisma.invoiceDefaults.update({
        where: { userId },
        data: {
          numberPrefix: normalized.numberPrefix,
          nextSequence: normalized.nextSequence,
          estimateNumberPrefix: normalized.estimateNumberPrefix,
          estimateNextSequence: normalized.estimateNextSequence,
        },
      });
    }
    return normalized;
  });
}

export async function GET(request: Request) {
  const access = await getAuthenticatedUser(request);
  if (access.response) return access.response;
  try {
    const defaults = await loadDefaults(access.user.id);
    return NextResponse.json(
      invoiceDefaultsResponseSchema.parse({
        defaults,
        nextNumber: formatInvoiceNumber(defaults.numberPrefix, defaults.nextSequence),
        nextEstimateNumber: formatInvoiceNumber(
          defaults.estimateNumberPrefix,
          defaults.estimateNextSequence,
        ),
      }),
    );
  } catch (error) {
    logApiFailure('invoice-defaults.get', error);
    return NextResponse.json({ error: 'Unable to load invoice defaults.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const access = await getAuthenticatedUser(request);
  if (access.response) return access.response;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ errors: { form: 'Send a valid JSON body.' } }, { status: 400 });
  }
  const parsed = invoiceDefaultsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: validationErrors(parsed.error) }, { status: 400 });
  }
  try {
    await withTransientDatabaseRetry(() =>
      prisma.invoiceDefaults.upsert({
        where: { userId: access.user.id },
        create: { userId: access.user.id, ...parsed.data },
        update: parsed.data,
      }),
    );
    const defaults = await loadDefaults(access.user.id);
    return NextResponse.json(
      invoiceDefaultsResponseSchema.parse({
        defaults,
        nextNumber: formatInvoiceNumber(defaults.numberPrefix, defaults.nextSequence),
        nextEstimateNumber: formatInvoiceNumber(
          defaults.estimateNumberPrefix,
          defaults.estimateNextSequence,
        ),
      }),
    );
  } catch (error) {
    logApiFailure('invoice-defaults.put', error);
    return NextResponse.json({ error: 'Unable to save invoice defaults.' }, { status: 500 });
  }
}
