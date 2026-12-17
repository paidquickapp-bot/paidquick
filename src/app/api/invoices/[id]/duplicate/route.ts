// @polsia:user-owned — Pro duplicate-source API for hosted invoices.
import 'server-only';

import { NextResponse } from 'next/server';
import { normalizePaymentRequest } from '@/lib/business/hosted-invoice-financials';
import {
  formatInvoiceNumber,
  nextUnusedInvoiceSequence,
  normalizeInvoiceDefaults,
  normalizePaymentTermsDays,
  paymentTermsDaysBetween,
} from '@/lib/business/invoice-defaults';
import { isInvoiceTemplate } from '@/lib/business/invoice-templates';
import { resolveInvoicePaymentText } from '@/lib/business/payment-links';
import { requireAccountAccess } from '@/lib/business/pro-access';
import {
  hostedInvoiceDuplicateResponseSchema,
  invoiceDraftSchema,
} from '@/lib/contracts/hosted-invoice';
import { prisma } from '@/lib/db';
import { readInvoiceLayout } from '@/lib/pdf/invoice-layout';
import { documentSpecSchema } from '@/lib/pdf/schema';

export const dynamic = 'force-dynamic';

function textMeta(
  document: { meta?: Array<{ label: string; value: string }> },
  label: string,
): string {
  return document.meta?.find((entry) => entry.label === label)?.value ?? '';
}

function splitAddress(value: string): [string, string, string] {
  const [name = '', contact = '', ...address] = value.split(' | ');
  return [name, contact, address.join(' | ')];
}

function centsToRate(value: number): string {
  return (value / 100).toFixed(2);
}

async function duplicatePreparation(userId: string) {
  const [settings, defaultsRow, invoices] = await Promise.all([
    prisma.invoicePaymentSettings.findUnique({ where: { userId } }),
    prisma.invoiceDefaults.findUnique({ where: { userId } }),
    prisma.hostedInvoice.findMany({ where: { userId }, select: { invoiceNumber: true } }),
  ]);
  const defaults = normalizeInvoiceDefaults(defaultsRow);
  const sequence = nextUnusedInvoiceSequence(
    defaults.numberPrefix,
    invoices.map((invoice) => invoice.invoiceNumber),
    defaults.nextSequence,
  );
  return {
    invoiceNumber: formatInvoiceNumber(defaults.numberPrefix, sequence),
    cashApp: settings?.cashApp ?? null,
  };
}

function prepareDuplicateDraft(
  draft: ReturnType<typeof invoiceDraftSchema.parse>,
  preparation: Awaited<ReturnType<typeof duplicatePreparation>>,
) {
  return {
    ...draft,
    invoiceNumber: preparation.invoiceNumber,
    notes: resolveInvoicePaymentText(
      draft.notes,
      preparation.invoiceNumber,
      preparation.cashApp,
      draft.invoiceNumber,
    ),
  };
}

function reconstructSource(invoice: {
  senderName: string;
  clientName: string;
  clientEmail: string;
  invoiceNumber: string;
  createdAt: Date;
  documentSpec: unknown;
  paymentRequestCents?: number | null;
  paymentRequestKind?: string | null;
}) {
  const document = documentSpecSchema.safeParse(invoice.documentSpec);
  if (!document.success) return null;
  const from = textMeta(document.data, 'From') || invoice.senderName;
  const billTo = textMeta(document.data, 'Bill to') || invoice.clientName;
  const [businessName, businessContact, businessAddress] = splitAddress(from);
  const [clientName, clientContact, clientAddress] = splitAddress(billTo);
  const issueDate =
    textMeta(document.data, 'Issue date') || invoice.createdAt.toISOString().slice(0, 10);
  const dueDate =
    textMeta(document.data, 'Due date') || textMeta(document.data, 'Due') || issueDate;
  const paymentTermsDays = paymentTermsDaysBetween(issueDate, dueDate);
  const lineItems = (document.data.lineItems ?? [])
    .filter((item) => item.unitAmountCents >= 0 && item.description.toLowerCase() !== 'discount')
    .map((item, index) => ({
      id: `line-${index + 1}`,
      description: item.description,
      quantity: String(item.quantity),
      rate: centsToRate(item.unitAmountCents),
    }));
  const taxMatch = /Tax:\s*([\d.]+)%/.exec(document.data.notes ?? '');
  const discountMatch = /Discount:\s*-(?:[$€£]|[A-Z]{3}\s*)?([\d,.]+)/.exec(
    document.data.notes ?? '',
  );
  const title = document.data.title;
  const template =
    readInvoiceLayout(invoice.documentSpec)?.template ??
    (title === 'INVOICE' ? 'classic' : title.startsWith('Invoice ') ? 'minimal' : 'modern');
  const draft = invoiceDraftSchema.parse({
    businessName: businessName || invoice.senderName,
    businessContact,
    businessAddress,
    clientName: clientName || invoice.clientName,
    clientContact: clientContact || invoice.clientEmail,
    clientAddress,
    invoiceNumber: invoice.invoiceNumber,
    issueDate,
    dueDate,
    taxRate: taxMatch?.[1] ?? '0',
    notes: document.data.notes ?? '',
    lineItems:
      lineItems.length > 0
        ? lineItems
        : [{ id: 'line-1', description: '', quantity: '1', rate: '' }],
  });
  return {
    draft,
    template,
    options: {
      currency: 'USD',
      discount: discountMatch?.[1]?.replaceAll(',', '') ?? '',
      logoDataUrl: null,
    },
    paymentRequest: normalizePaymentRequest(
      invoice.paymentRequestKind,
      invoice.paymentRequestCents,
      document.data.totalCents ?? 0,
    ),
    paymentTermsDays: paymentTermsDays ?? undefined,
    source: 'reconstructed' as const,
  };
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  // Free accounts can repeat a saved invoice too; the editor keeps Pro-only parts locked.
  let user: Awaited<ReturnType<typeof requireAccountAccess>>['user'];
  try {
    ({ user } = await requireAccountAccess(request));
  } catch (response) {
    return response as Response;
  }
  const { id } = await params;
  const invoice = await prisma.hostedInvoice.findFirst({ where: { id, userId: user.id } });
  if (!invoice) return NextResponse.json({ error: 'Hosted invoice not found.' }, { status: 404 });
  const preparation = await duplicatePreparation(user.id);
  const sourceDocument = documentSpecSchema.safeParse(invoice.documentSpec);
  const sourceTotalCents = sourceDocument.success ? (sourceDocument.data.totalCents ?? 0) : 0;

  const snapshot = invoice.sourceDraft;
  if (snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot)) {
    const value = snapshot as {
      draft?: unknown;
      template?: unknown;
      options?: unknown;
      paymentRequest?: unknown;
      paymentTermsDays?: unknown;
    };
    const draft = invoiceDraftSchema.safeParse(value.draft);
    const template = isInvoiceTemplate(value.template) ? value.template : null;
    const options = value.options && typeof value.options === 'object' ? value.options : null;
    if (draft.success && template && options) {
      const parsed = hostedInvoiceDuplicateResponseSchema.safeParse({
        draft: {
          ...prepareDuplicateDraft(draft.data, preparation),
          clientContact: draft.data.clientContact || invoice.clientEmail,
          issueDate: new Date().toISOString().slice(0, 10),
          dueDate: '',
        },
        template,
        options,
        paymentRequest:
          value.paymentRequest ??
          normalizePaymentRequest(
            invoice.paymentRequestKind,
            invoice.paymentRequestCents,
            sourceTotalCents,
          ),
        paymentTermsDays:
          typeof value.paymentTermsDays === 'number'
            ? normalizePaymentTermsDays(value.paymentTermsDays)
            : documentSourcePaymentTermsDays(sourceDocument),
        language: invoice.language === 'es' ? 'es' : 'en',
        savedClientId: invoice.savedClientId,
        source: 'snapshot',
      });
      if (parsed.success) return NextResponse.json(parsed.data);
    }
  }
  const reconstructed = reconstructSource(invoice);
  if (!reconstructed)
    return NextResponse.json({ error: 'This invoice cannot be duplicated.' }, { status: 404 });
  return NextResponse.json(
    hostedInvoiceDuplicateResponseSchema.parse({
      ...reconstructed,
      draft: {
        ...prepareDuplicateDraft(reconstructed.draft, preparation),
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: '',
      },
      language: invoice.language === 'es' ? 'es' : 'en',
      savedClientId: invoice.savedClientId,
    }),
  );
}

function documentSourcePaymentTermsDays(
  document: ReturnType<typeof documentSpecSchema.safeParse>,
): number | undefined {
  if (!document.success) return undefined;
  const issueDate = textMeta(document.data, 'Issue date');
  const dueDate = textMeta(document.data, 'Due date') || textMeta(document.data, 'Due');
  return paymentTermsDaysBetween(issueDate, dueDate) ?? undefined;
}
