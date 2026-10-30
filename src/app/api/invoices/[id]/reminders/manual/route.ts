// @polsia:user-owned — owner-authorized one-time invoice reminder API.
import 'server-only';

import { NextResponse } from 'next/server';
import { canonicalUrl, hostedInvoicePath } from '@/lib/business/canonical-url';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import { requireProAccess } from '@/lib/business/pro-access';
import {
  releaseTrialUsage,
  reserveTrialUsage,
  TrialUsageError,
} from '@/lib/business/pro-trial-usage';
import {
  resolveSavedClientRecipient,
  SavedClientRecipientUnavailableError,
} from '@/lib/business/saved-client-recipient';
import {
  invoiceManualReminderPreviewSchema,
  invoiceManualReminderRequestSchema,
  invoiceManualReminderResponseSchema,
} from '@/lib/contracts/invoice-manual-reminder';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { manualInvoiceReminderEmail } from '@/lib/email/templates';

export const dynamic = 'force-dynamic';

const MANUAL_REMINDER_COOLDOWN_MS = 60_000;
const MANUAL_REMINDER_LOCK_MS = 2 * 60_000;
const HISTORY_LIMIT = 10;

type RouteContext = { params: Promise<{ id: string }> };

async function authorizedInvoice(request: Request, invoiceId: string) {
  const user = await requireProAccess(request);
  const invoice = await prisma.hostedInvoice.findFirst({
    where: { id: invoiceId, userId: user.id },
  });
  return { user, invoice };
}

function futureCooldown(
  lastAttemptAt: Date | null | undefined,
  lockUntil: Date | null | undefined,
  now = new Date(),
): Date | null {
  const cooldown = lastAttemptAt
    ? new Date(lastAttemptAt.getTime() + MANUAL_REMINDER_COOLDOWN_MS)
    : null;
  const active = [cooldown, lockUntil ?? null]
    .filter((value): value is Date => value !== null && value.getTime() > now.getTime())
    .sort((left, right) => right.getTime() - left.getTime());
  return active[0] ?? null;
}

async function makePreview(
  invoice: NonNullable<Awaited<ReturnType<typeof prisma.hostedInvoice.findFirst>>>,
  userId: string,
) {
  const recipient = await resolveSavedClientRecipient({
    userId,
    clientName: invoice.clientName,
    snapshotEmail: invoice.clientEmail,
    savedClientId: invoice.savedClientId,
  });
  const [financials, state, history] = await Promise.all([
    getHostedInvoiceFinancials(invoice),
    prisma.invoiceManualReminderState.findUnique({ where: { invoiceId: invoice.id } }),
    prisma.invoiceManualReminderDelivery.findMany({
      where: { invoiceId: invoice.id, userId },
      orderBy: { attemptedAt: 'desc' },
      take: HISTORY_LIMIT,
    }),
  ]);
  const cooldownUntil = futureCooldown(state?.lastAttemptAt, state?.lockUntil);
  return invoiceManualReminderPreviewSchema.parse({
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    recipient: recipient.email,
    recipientSource: recipient.source,
    snapshotEmail: invoice.clientEmail,
    snapshotDiffers: recipient.email !== invoice.clientEmail,
    remainingCents: financials.payments.summary.remainingCents,
    currency: financials.currency,
    hostedUrl: canonicalUrl(hostedInvoicePath(invoice.token)),
    cooldownUntil: cooldownUntil?.toISOString() ?? null,
    history: history.map((item) => ({
      id: item.id,
      recipient: item.recipient,
      balanceCents: item.balanceCents,
      attemptedAt: item.attemptedAt.toISOString(),
      sentAt: item.sentAt?.toISOString() ?? null,
      lastError: item.lastError,
    })),
  });
}

function retryAfterSeconds(
  lastAttemptAt: Date | null | undefined,
  lockUntil: Date | null | undefined,
  now = new Date(),
): number {
  const until = futureCooldown(lastAttemptAt, lockUntil, now);
  return until ? Math.max(1, Math.ceil((until.getTime() - now.getTime()) / 1000)) : 1;
}

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const { user, invoice } = await authorizedInvoice(request, id);
    if (!invoice) return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
    return NextResponse.json(await makePreview(invoice, user.id));
  } catch (error) {
    if (error instanceof Response) return error;
    if (error instanceof SavedClientRecipientUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: 'Unable to load the reminder preview.' }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (error) {
    return error instanceof Response
      ? error
      : NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const { id } = await params;
  const invoice = await prisma.hostedInvoice.findFirst({ where: { id, userId: user.id } });
  if (!invoice) return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  const requestBody = await request.json().catch(() => null);
  const parsed = invoiceManualReminderRequestSchema.safeParse(requestBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Confirm the displayed recipient before sending.' },
      { status: 400 },
    );
  }

  let recipient: Awaited<ReturnType<typeof resolveSavedClientRecipient>>;
  let financials: Awaited<ReturnType<typeof getHostedInvoiceFinancials>>;
  try {
    recipient = await resolveSavedClientRecipient({
      userId: user.id,
      clientName: invoice.clientName,
      snapshotEmail: invoice.clientEmail,
      savedClientId: invoice.savedClientId,
    });
    if (recipient.email !== parsed.data.confirmedRecipient) {
      return NextResponse.json(
        {
          error: 'The current saved email changed. Review the updated recipient before sending.',
          recipient: recipient.email,
        },
        { status: 409 },
      );
    }
    financials = await getHostedInvoiceFinancials(invoice);
  } catch (error) {
    if (error instanceof SavedClientRecipientUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: 'Unable to prepare this reminder.' }, { status: 500 });
  }

  const recipientEmail = recipient.email;
  const balanceCents = financials.payments.summary.remainingCents;
  if (balanceCents <= 0) {
    return NextResponse.json(
      { error: 'This invoice has no remaining balance to remind about.' },
      { status: 409 },
    );
  }

  const now = new Date();
  try {
    await prisma.invoiceManualReminderState.upsert({
      where: { invoiceId: invoice.id },
      create: { invoiceId: invoice.id, userId: user.id },
      update: { userId: user.id },
    });
  } catch {
    return NextResponse.json({ error: 'Unable to prepare this reminder.' }, { status: 500 });
  }

  const claimed = await prisma.invoiceManualReminderState.updateMany({
    where: {
      invoiceId: invoice.id,
      userId: user.id,
      AND: [
        {
          OR: [
            { lastAttemptAt: null },
            { lastAttemptAt: { lte: new Date(now.getTime() - MANUAL_REMINDER_COOLDOWN_MS) } },
          ],
        },
        { OR: [{ lockUntil: null }, { lockUntil: { lte: now } }] },
      ],
    },
    data: {
      lastAttemptAt: now,
      lockUntil: new Date(now.getTime() + MANUAL_REMINDER_LOCK_MS),
    },
  });
  if (claimed.count !== 1) {
    const state = await prisma.invoiceManualReminderState.findUnique({
      where: { invoiceId: invoice.id },
      select: { lastAttemptAt: true, lockUntil: true },
    });
    const retryAfter = retryAfterSeconds(state?.lastAttemptAt, state?.lockUntil, now);
    return NextResponse.json(
      {
        error: `A reminder was just attempted. Try again in ${retryAfter} seconds.`,
        retryAfterSeconds: retryAfter,
      },
      { status: 429 },
    );
  }

  let currentFinancials: Awaited<ReturnType<typeof getHostedInvoiceFinancials>>;
  try {
    currentFinancials = await getHostedInvoiceFinancials(invoice);
  } catch {
    await prisma.invoiceManualReminderState
      .update({
        where: { invoiceId: invoice.id },
        data: { lastAttemptAt: null, lockUntil: null },
      })
      .catch(() => undefined);
    return NextResponse.json({ error: 'Unable to refresh the invoice balance.' }, { status: 500 });
  }
  const currentBalanceCents = currentFinancials.payments.summary.remainingCents;
  if (currentBalanceCents <= 0) {
    await prisma.invoiceManualReminderState
      .update({
        where: { invoiceId: invoice.id },
        data: { lastAttemptAt: null, lockUntil: null },
      })
      .catch(() => undefined);
    return NextResponse.json(
      { error: 'This invoice has no remaining balance to remind about.' },
      { status: 409 },
    );
  }

  const hostedUrl = canonicalUrl(hostedInvoicePath(invoice.token));
  let delivery: Awaited<ReturnType<typeof prisma.invoiceManualReminderDelivery.create>>;
  try {
    delivery = await prisma.invoiceManualReminderDelivery.create({
      data: {
        invoiceId: invoice.id,
        userId: user.id,
        recipient: recipientEmail,
        balanceCents: currentBalanceCents,
        hostedUrl,
        attemptedAt: now,
      },
    });
    await prisma.hostedInvoice.update({
      where: { id: invoice.id },
      data: { clientEmail: recipientEmail, savedClientId: recipient.savedClientId },
    });
  } catch {
    await prisma.invoiceManualReminderState
      .update({
        where: { invoiceId: invoice.id },
        data: { lockUntil: null },
      })
      .catch(() => undefined);
    return NextResponse.json({ error: 'Unable to record this reminder attempt.' }, { status: 500 });
  }

  let usageReservation: Awaited<ReturnType<typeof reserveTrialUsage>>;
  try {
    usageReservation = await reserveTrialUsage(user.id, 'reminder');
  } catch (error) {
    if (error instanceof TrialUsageError) {
      await Promise.all([
        prisma.invoiceManualReminderDelivery.update({
          where: { id: delivery.id },
          data: { lastError: error.message },
        }),
        prisma.invoiceManualReminderState.update({
          where: { invoiceId: invoice.id },
          data: { lockUntil: null },
        }),
      ]).catch(() => undefined);
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json({ error: 'Unable to prepare this reminder.' }, { status: 500 });
  }

  try {
    await sendAcceptedEmail({
      to: recipientEmail,
      ...manualInvoiceReminderEmail({
        senderName: invoice.senderName,
        clientName: invoice.clientName,
        invoiceNumber: invoice.invoiceNumber,
        remainingCents: currentBalanceCents,
        currency: currentFinancials.currency,
        hostedUrl,
        trialAttribution: usageReservation.reserved,
        language: invoice.language === 'es' ? 'es' : 'en',
      }),
    });
  } catch (error) {
    await releaseTrialUsage(usageReservation);
    const message = error instanceof Error ? error.message : 'Reminder delivery failed.';
    let failureHistoryRecorded = true;
    await Promise.all([
      prisma.invoiceManualReminderDelivery.update({
        where: { id: delivery.id },
        data: { lastError: message },
      }),
      prisma.invoiceManualReminderState.update({
        where: { invoiceId: invoice.id },
        data: { lockUntil: null },
      }),
    ]).catch(() => {
      failureHistoryRecorded = false;
    });
    const retryAfter = retryAfterSeconds(now, null);
    return NextResponse.json(
      {
        error: failureHistoryRecorded
          ? 'The reminder could not be delivered. The failed attempt was recorded.'
          : 'The reminder could not be delivered, and the failed attempt could not be added to history.',
        retryAfterSeconds: retryAfter,
      },
      { status: 502 },
    );
  }

  const sentAt = new Date();
  const cooldownUntil = new Date(now.getTime() + MANUAL_REMINDER_COOLDOWN_MS);
  try {
    await Promise.all([
      prisma.invoiceManualReminderDelivery.update({
        where: { id: delivery.id },
        data: { sentAt, lastError: null },
      }),
      prisma.invoiceManualReminderState.update({
        where: { invoiceId: invoice.id },
        data: { lockUntil: null },
      }),
    ]);
  } catch {
    return NextResponse.json(
      {
        error:
          'The email service accepted this reminder, but its send history could not be confirmed.',
      },
      { status: 500 },
    );
  }
  return NextResponse.json(
    invoiceManualReminderResponseSchema.parse({
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      recipient: recipientEmail,
      remainingCents: currentBalanceCents,
      hostedUrl,
      sentAt: sentAt.toISOString(),
      cooldownUntil: cooldownUntil.toISOString(),
    }),
  );
}
