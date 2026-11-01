// @polsia:user-owned — Pro hosted-invoice creation API.
import 'server-only';

import { NextResponse } from 'next/server';
import { canonicalUrl, hostedInvoicePath } from '@/lib/business/canonical-url';
import { createHostedInvoice } from '@/lib/business/hosted-invoice-delivery';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import {
  calculateInvoiceTotals,
  normalizeInvoiceOptions,
  validateInvoice,
} from '@/lib/business/invoice';
import { projectInvoiceStatus } from '@/lib/business/invoice-status';
import {
  claimDraftAttachments,
  countJobAttachmentsByInvoice,
} from '@/lib/business/job-attachments';
import { aggregateMoneyOwed, type MoneyOwedPaymentEvent } from '@/lib/business/money-owed';
import { requireProAccess } from '@/lib/business/pro-access';
import { SavedClientRecipientUnavailableError } from '@/lib/business/saved-client-recipient';
import { findSharePhone, partyContactSegment } from '@/lib/business/share-links';
import {
  hostedInvoiceCreateRequestSchema,
  hostedInvoiceCreateResponseSchema,
  hostedInvoiceListResponseSchema,
} from '@/lib/contracts/hosted-invoice';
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

export async function POST(request: Request) {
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
    return NextResponse.json({ errors: { form: 'Send a valid JSON body.' } }, { status: 400 });
  }

  const parsed = hostedInvoiceCreateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: validationErrors(parsed.error) }, { status: 400 });
  }

  const validationDraft = parsed.data.useAutomaticNumber
    ? {
        ...parsed.data.draft,
        invoiceNumber: parsed.data.draft.invoiceNumber.trim() || 'AUTO',
        dueDate: parsed.data.draft.dueDate || parsed.data.draft.issueDate,
      }
    : parsed.data.draft;
  const options = normalizeInvoiceOptions(parsed.data.options);
  const invoiceErrors = validateInvoice(validationDraft, options);
  const totalCents = calculateInvoiceTotals(validationDraft, options).totalCents;
  if (parsed.data.paymentRequest && parsed.data.paymentRequest.amountCents > totalCents) {
    invoiceErrors.paymentRequest = 'The requested amount cannot be greater than the invoice total.';
  }
  if (Object.keys(invoiceErrors).length > 0) {
    return NextResponse.json({ errors: invoiceErrors }, { status: 400 });
  }

  try {
    const { invoice, document, hostedUrl } = await createHostedInvoice({
      userId: user.id,
      senderName: user.name,
      clientEmail: parsed.data.clientEmail,
      savedClientId: parsed.data.savedClientId,
      draft: parsed.data.draft,
      template: parsed.data.template,
      options,
      paymentTermsDays: parsed.data.paymentTermsDays,
      paymentRequest: parsed.data.paymentRequest ?? null,
      language: parsed.data.language,
      useAutomaticNumber: parsed.data.useAutomaticNumber,
    });
    await claimDraftAttachments({
      draftId: parsed.data.attachmentDraftId,
      userId: user.id,
      owner: { invoiceId: invoice.id },
    });

    return NextResponse.json(
      hostedInvoiceCreateResponseSchema.parse({
        id: invoice.id,
        hostedUrl,
        fileName: document.fileName,
        invoiceNumber: invoice.invoiceNumber,
        clientEmail: invoice.clientEmail,
      }),
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof SavedClientRecipientUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: 'Unable to publish this invoice right now.' },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  let user: Awaited<ReturnType<typeof requireProAccess>>;
  try {
    user = await requireProAccess(request);
  } catch (response) {
    return response as Response;
  }

  try {
    const invoices = await prisma.hostedInvoice.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });
    const now = new Date();
    const savedClientIds = [
      ...new Set(
        invoices
          .map((invoice) => invoice.savedClientId)
          .filter((id): id is string => typeof id === 'string'),
      ),
    ];
    const [savedClientPhone, photoCounts] = await Promise.all([
      loadSavedClientPhones(user.id, savedClientIds),
      countJobAttachmentsByInvoice(
        user.id,
        invoices.map((invoice) => invoice.id),
      ),
    ]);
    const baseItems = await Promise.all(
      invoices.map(async (invoice) => {
        const document = documentSpecSchema.safeParse(invoice.documentSpec);
        if (!document.success) return null;

        const dueDate = metaValue(document.data, 'Due date');
        const financials = await getHostedInvoiceFinancials(invoice, now);
        const payments = financials.payments;
        return {
          id: invoice.id,
          language: invoice.language === 'es' ? 'es' : 'en',
          hostedUrl: canonicalUrl(hostedInvoicePath(invoice.token)),
          invoiceNumber: invoice.invoiceNumber,
          clientName: invoice.clientName,
          senderName: invoice.senderName,
          clientPhone: findSharePhone([
            sourceDraftClientContact(invoice.sourceDraft),
            partyContactSegment(document.data.meta?.find((row) => row.label === 'Bill to')?.value),
            invoice.savedClientId ? savedClientPhone.get(invoice.savedClientId) : null,
          ]),
          photoCount: photoCounts.get(invoice.id) ?? 0,
          createdAt: invoice.createdAt.toISOString(),
          sentAt: invoice.sentAt?.toISOString() ?? null,
          firstViewedAt: invoice.firstViewedAt?.toISOString() ?? null,
          dueDate,
          totalCents: financials.totalCents,
          lateFeeCents: financials.lateFeeCents,
          currency: financials.baseDocument.currency ?? 'USD',
          paymentRequest: financials.paymentRequest,
          paidCents: payments.summary.paidCents,
          remainingCents: payments.summary.remainingCents,
          pendingCents: payments.summary.pendingCents,
          reportedCents: payments.summary.reportedCents,
          report: payments.report,
          status: projectInvoiceStatus({
            sentAt: invoice.sentAt,
            firstViewedAt: invoice.firstViewedAt,
            dueDate,
            summary: payments.summary,
            reportStatus: payments.report?.status === 'reported' ? 'reported' : null,
            now,
          }),
        };
      }),
    );

    const validItems = baseItems.filter((item): item is NonNullable<typeof item> => item !== null);
    const invoiceIds = validItems.map((item) => item.id);
    const [onlinePayments, offlinePayments, confirmedReports] = await Promise.all([
      prisma.invoicePayment.findMany({
        where: {
          userId: user.id,
          invoiceId: { in: invoiceIds },
          status: 'succeeded',
          succeededAt: { not: null },
        },
        select: { invoiceId: true, amountCents: true, succeededAt: true },
      }),
      prisma.invoiceOfflinePayment.findMany({
        where: { userId: user.id, invoiceId: { in: invoiceIds } },
        select: { invoiceId: true, amountCents: true, paidAt: true },
      }),
      prisma.invoicePaymentReport.findMany({
        where: {
          userId: user.id,
          invoiceId: { in: invoiceIds },
          status: 'confirmed',
          confirmedAt: { not: null },
        },
        select: { invoiceId: true, reportedAmountCents: true, confirmedAt: true },
      }),
    ]);

    const settledEventsByInvoiceId: Record<string, MoneyOwedPaymentEvent[]> = {};
    function addSettledEvent(invoiceId: string, event: MoneyOwedPaymentEvent) {
      const events = settledEventsByInvoiceId[invoiceId];
      if (events) {
        events.push(event);
      } else {
        settledEventsByInvoiceId[invoiceId] = [event];
      }
    }
    for (const payment of onlinePayments) {
      if (payment.succeededAt) {
        addSettledEvent(payment.invoiceId, {
          amountCents: payment.amountCents,
          settledAt: payment.succeededAt,
          status: 'succeeded',
        });
      }
    }
    for (const payment of offlinePayments) {
      addSettledEvent(payment.invoiceId, {
        amountCents: payment.amountCents,
        settledAt: payment.paidAt,
        status: 'succeeded',
      });
    }
    for (const report of confirmedReports) {
      if (report.confirmedAt) {
        addSettledEvent(report.invoiceId, {
          amountCents: report.reportedAmountCents,
          settledAt: report.confirmedAt,
          status: 'confirmed',
        });
      }
    }

    const aggregation = aggregateMoneyOwed(validItems, settledEventsByInvoiceId, now);

    return NextResponse.json(hostedInvoiceListResponseSchema.parse(aggregation));
  } catch {
    return NextResponse.json({ error: 'Unable to load hosted invoices.' }, { status: 500 });
  }
}

/** Saved-client phones for text reminders. Optional enrichment: failures yield an empty map. */
async function loadSavedClientPhones(
  userId: string,
  ids: string[],
): Promise<Map<string, string | null>> {
  if (ids.length === 0) return new Map();
  try {
    const clients = await prisma.savedClient.findMany({
      where: { userId, id: { in: ids } },
      select: { id: true, phone: true },
    });
    return new Map(clients.map((client) => [client.id, client.phone]));
  } catch {
    return new Map();
  }
}

function sourceDraftClientContact(sourceDraft: unknown): string | null {
  if (!sourceDraft || typeof sourceDraft !== 'object') return null;
  const draft = (sourceDraft as { draft?: unknown }).draft;
  if (!draft || typeof draft !== 'object') return null;
  const contact = (draft as { clientContact?: unknown }).clientContact;
  return typeof contact === 'string' ? contact : null;
}

function metaValue(
  documentSpec: { meta?: Array<{ label: string; value: string }> },
  label: string,
) {
  return documentSpec.meta?.find((row) => row.label === label)?.value ?? 'the listed due date';
}
