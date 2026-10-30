// @polsia:user-owned — Pro owner-scoped invoice reminder settings API.
import 'server-only';

import { NextResponse } from 'next/server';
import {
  calculateReminderDates,
  extractDueDate,
  REMINDER_OCCURRENCES,
} from '@/lib/business/invoice-reminder-rules';
import { getDefaultInvoiceReminderSettings } from '@/lib/business/invoice-reminders';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  invoiceReminderSettingsPayloadSchema,
  invoiceReminderSettingsResponseSchema,
} from '@/lib/contracts/invoice-reminders';
import { prisma } from '@/lib/db';
import { documentSpecSchema } from '@/lib/pdf/schema';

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

async function getOwnedInvoice(request: Request, invoiceId: string) {
  const user = await requireProAccess(request);
  const invoice = await prisma.hostedInvoice.findFirst({
    where: { id: invoiceId, userId: user.id },
  });
  return { user, invoice };
}

async function responseForInvoice(
  invoice: NonNullable<Awaited<ReturnType<typeof prisma.hostedInvoice.findFirst>>>,
) {
  const document = documentSpecSchema.safeParse(invoice.documentSpec);
  const dueDate = document.success ? extractDueDate(document.data.meta) : null;
  const dates = dueDate ? calculateReminderDates(dueDate) : null;
  if (!dates) return null;
  const settingsRow = await prisma.invoiceReminderSettings.findUnique({
    where: { invoiceId: invoice.id },
  });
  const settings = settingsRow ?? getDefaultInvoiceReminderSettings();
  const deliveries = await prisma.invoiceReminderDelivery.findMany({
    where: { invoiceId: invoice.id },
    orderBy: { targetDate: 'asc' },
  });
  const deliveryByKind = new Map(deliveries.map((delivery) => [delivery.kind, delivery]));
  const summary = REMINDER_OCCURRENCES.map((occurrence) => {
    const delivery = deliveryByKind.get(occurrence.kind);
    return {
      kind: occurrence.kind,
      targetDate: dates[occurrence.kind],
      sentAt: delivery?.sentAt?.toISOString() ?? null,
      attemptedAt: delivery?.attemptedAt?.toISOString() ?? null,
      attemptCount: delivery?.attemptCount ?? 0,
      lastError: delivery?.lastError ?? null,
    };
  });
  const sentDates = deliveries
    .map((delivery) => delivery.sentAt?.getTime() ?? 0)
    .filter((value) => value > 0);
  const value = {
    invoiceId: invoice.id,
    ...settings,
    unsubscribedAt: settingsRow?.unsubscribedAt?.toISOString() ?? null,
    deliveries: summary,
    lastSentAt: sentDates.length ? new Date(Math.max(...sentDates)).toISOString() : null,
  };
  return invoiceReminderSettingsResponseSchema.parse(value);
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { invoice } = await getOwnedInvoice(request, id);
    if (!invoice) return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
    const response = await responseForInvoice(invoice);
    if (!response)
      return NextResponse.json({ error: 'This invoice has no valid due date.' }, { status: 400 });
    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json({ error: 'Unable to load reminder settings.' }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { user, invoice } = await getOwnedInvoice(request, id);
    if (!invoice) return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
    const body = await request.json().catch(() => null);
    const parsed = invoiceReminderSettingsPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ errors: validationErrors(parsed.error) }, { status: 400 });
    }
    await prisma.invoiceReminderSettings.upsert({
      where: { invoiceId: invoice.id },
      create: { invoiceId: invoice.id, userId: user.id, ...parsed.data },
      update: parsed.data,
    });
    const response = await responseForInvoice(invoice);
    if (!response)
      return NextResponse.json({ error: 'This invoice has no valid due date.' }, { status: 400 });
    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof Response) return error;
    return NextResponse.json({ error: 'Unable to save reminder settings.' }, { status: 500 });
  }
}
