// @polsia:user-owned — shared hosted-invoice creation and email delivery path.
import 'server-only';

import { randomBytes } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { canonicalUrl, hostedInvoicePath } from '@/lib/business/canonical-url';
import { ensureClientPortal } from '@/lib/business/client-portal';
import { getHostedInvoiceFinancials } from '@/lib/business/hosted-invoice-financials';
import type { InvoiceDraft, InvoiceEditorOptions, InvoiceTemplate } from '@/lib/business/invoice';
import {
  buildInvoiceDocument,
  effectiveInvoiceBusinessName,
  storedInvoiceBusinessName,
} from '@/lib/business/invoice';
import { DEFAULT_PRO_HIDE_PAIDQUICK_FOOTER } from '@/lib/business/invoice-attribution';
import {
  addInvoiceDays,
  formatInvoiceNumber,
  invoicePaymentTermsLabel,
  nextUnusedInvoiceSequence,
  normalizeInvoiceDefaults,
  normalizePaymentTermsDays,
  paymentTermsDaysBetween,
} from '@/lib/business/invoice-defaults';
import { preflightInvoicePdf } from '@/lib/business/invoice-pdf-delivery';
import { FREE_INVOICE_TEMPLATE } from '@/lib/business/invoice-templates';
import {
  findUnresolvedPaymentPlaceholders,
  resolveInvoicePaymentText,
} from '@/lib/business/payment-links';
import { releaseTrialUsage, reserveTrialUsage } from '@/lib/business/pro-trial-usage';
import { recordInvoiceCreatedEvent, recordProductEvent } from '@/lib/business/product-events';
import {
  resolveSavedClientLanguage,
  resolveSavedClientRecipient,
  SavedClientRecipientUnavailableError,
} from '@/lib/business/saved-client-recipient';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import type { PaymentRequest } from '@/lib/contracts/hosted-invoice';
import { invoiceBrandingResponseSchema } from '@/lib/contracts/invoice-branding';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { invoiceEmail } from '@/lib/email/templates';
import { documentSpecSchema } from '@/lib/pdf/schema';

function createToken() {
  return randomBytes(32).toString('base64url');
}

function metaValue(
  documentSpec: { meta?: Array<{ label: string; value: string }> },
  label: string,
  fallback = '',
) {
  return documentSpec.meta?.find((row) => row.label === label)?.value ?? fallback;
}

type PaymentSettingsRow = {
  stripePaymentLink: string | null;
  zelle: string | null;
  venmo: string | null;
  paypal: string | null;
  cashApp: string | null;
  squarePaymentLink: string | null;
  bankTransfer: string | null;
  check: string | null;
};

export function hasSavedPaymentDestination(settings: PaymentSettingsRow | null): boolean {
  return Boolean(settings && Object.values(settings).some((value) => value?.trim()));
}

export class UnresolvedInvoicePaymentInstructionsError extends Error {
  readonly placeholders: string[];

  constructor(placeholders: string[]) {
    super(
      `Replace unresolved payment placeholders (${placeholders.join(', ')}) with your real payment details before sending this invoice.`,
    );
    this.name = 'UnresolvedInvoicePaymentInstructionsError';
    this.placeholders = placeholders;
  }
}

export function assertInvoicePaymentInstructionsResolved(input: {
  notes?: string | null;
  instructions?: Record<string, string | null> | null;
}): void {
  const placeholders = findUnresolvedPaymentPlaceholders([
    input.notes,
    ...Object.values(input.instructions ?? {}),
  ]);
  if (placeholders.length > 0) {
    throw new UnresolvedInvoicePaymentInstructionsError(placeholders);
  }
}

const MAX_SERIALIZABLE_TRANSACTION_ATTEMPTS = 8;

function isSerializableTransactionConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2034';
}

async function runSerializableTransaction<T>(
  operation: (transaction: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; attempt < MAX_SERIALIZABLE_TRANSACTION_ATTEMPTS; attempt += 1) {
    try {
      return await prisma.$transaction(operation, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (
        !isSerializableTransactionConflict(error) ||
        attempt === MAX_SERIALIZABLE_TRANSACTION_ATTEMPTS - 1
      ) {
        throw error;
      }
    }
  }

  throw new Error('Serializable invoice transaction did not complete.');
}

export async function createHostedInvoice(input: {
  userId: string;
  senderName: string;
  clientEmail: string;
  savedClientId?: string | null;
  draft: InvoiceDraft;
  template: InvoiceTemplate;
  options?: InvoiceEditorOptions;
  paymentTermsDays?: number;
  useAutomaticNumber?: boolean;
  paymentRequest?: PaymentRequest | null;
  language?: DocumentLanguage;
  /**
   * 'free' = a signed-in free account (option 1, Dec 16, 2026): saved to the list with a running
   * number, but no saved-client lookup, logo, accent, deposit request, late fee or Pay buttons.
   */
  plan?: 'free' | 'pro';
}) {
  const free = input.plan === 'free';
  const recipient = free
    ? { email: input.clientEmail.trim(), savedClientId: null }
    : await resolveSavedClientRecipient({
        userId: input.userId,
        clientName: input.draft.clientName,
        snapshotEmail: input.clientEmail,
        savedClientId: input.savedClientId,
      });
  const language =
    input.language ??
    (free
      ? 'en'
      : await resolveSavedClientLanguage({
          userId: input.userId,
          savedClientId: recipient.savedClientId,
        }));
  const token = createToken();
  const settings = free
    ? null
    : await prisma.invoicePaymentSettings.findUnique({
        where: { userId: input.userId },
      });
  const brandingRow = free
    ? null
    : await prisma.invoiceBrandingSettings.findUnique({
        where: { userId: input.userId },
      });
  const branding = invoiceBrandingResponseSchema.parse({
    invoiceAccentColor: brandingRow?.invoiceAccentColor ?? null,
    logoDataUrl: brandingRow?.logoDataUrl ?? null,
    hidePaidQuickFooter: free
      ? false
      : (brandingRow?.hidePaidQuickFooter ?? DEFAULT_PRO_HIDE_PAIDQUICK_FOOTER),
  });
  const paymentRequest = free ? null : (input.paymentRequest ?? null);
  const invoice = await runSerializableTransaction(async (transaction) => {
    const defaultsRow = await transaction.invoiceDefaults.upsert({
      where: { userId: input.userId },
      create: { userId: input.userId },
      update: {},
    });
    const defaults = normalizeInvoiceDefaults(defaultsRow);
    let draft = input.draft;
    const paymentTermsDays = normalizePaymentTermsDays(
      input.paymentTermsDays ?? defaults.paymentTermsDays,
    );
    // Hosted invoices receive an account-scoped number unless a caller explicitly
    // supplies a number from another allocator (for example, a recurring schedule).
    const existingInvoices = await transaction.hostedInvoice.findMany({
      where: { userId: input.userId },
      select: { invoiceNumber: true },
    });
    const existingNumbers = existingInvoices.map((row) => row.invoiceNumber);
    const sequence = nextUnusedInvoiceSequence(
      defaults.numberPrefix,
      existingNumbers,
      defaults.nextSequence,
    );
    const automaticNumber = formatInvoiceNumber(defaults.numberPrefix, sequence);
    const requestedNumber = input.draft.invoiceNumber.trim();
    const requestedNumberAlreadyUsed = existingNumbers.some(
      (number) => number.trim().toUpperCase() === requestedNumber.toUpperCase(),
    );
    const assignAutomaticNumber = input.useAutomaticNumber !== false || requestedNumberAlreadyUsed;
    draft = {
      ...draft,
      invoiceNumber: assignAutomaticNumber ? automaticNumber : requestedNumber,
    };
    await transaction.invoiceDefaults.update({
      where: { userId: input.userId },
      data: { nextSequence: assignAutomaticNumber ? sequence + 1 : defaults.nextSequence },
    });
    draft = {
      ...draft,
      dueDate: addInvoiceDays(draft.issueDate, paymentTermsDays),
      notes: resolveInvoicePaymentText(
        draft.notes.trim() || defaults.defaultNotes,
        draft.invoiceNumber,
        settings?.cashApp,
        input.draft.invoiceNumber,
      ),
    };
    const template = free ? FREE_INVOICE_TEMPLATE : input.template;
    const documentOptions: InvoiceEditorOptions | undefined =
      free && input.options
        ? { ...input.options, logoDataUrl: null, accentColor: null }
        : input.options;
    const document = buildInvoiceDocument(draft, template, branding, documentOptions, {
      paymentTermsDays,
      fallbackBusinessName: input.senderName,
    });
    const senderName = effectiveInvoiceBusinessName(draft.businessName, input.senderName);
    const options = {
      currency: input.options?.currency ?? 'USD',
      discount: input.options?.discount ?? '',
      logoDataUrl: free ? null : (branding.logoDataUrl ?? input.options?.logoDataUrl ?? null),
      ...(!free && input.options?.accentColor ? { accentColor: input.options.accentColor } : {}),
    } satisfies InvoiceEditorOptions;
    const created = await transaction.hostedInvoice.create({
      data: {
        token,
        userId: input.userId,
        senderName,
        clientName: draft.clientName.trim(),
        clientEmail: recipient.email,
        savedClientId: recipient.savedClientId,
        language,
        invoiceNumber: draft.invoiceNumber.trim(),
        documentSpec: document.documentSpec,
        sourceDraft: {
          draft,
          template,
          options,
          paymentRequest,
          paymentTermsDays,
          ...(free ? { plan: 'free' } : {}),
        } as unknown as Prisma.InputJsonValue,
        paymentRequestCents: paymentRequest?.amountCents ?? null,
        paymentRequestKind: paymentRequest?.kind ?? null,
        lateFeeEnabled: free ? false : defaults.lateFeeEnabled,
        lateFeeDays: defaults.lateFeeDays,
      },
    });
    await transaction.invoicePaymentInstructions.create({
      data: {
        invoiceId: created.id,
        stripePaymentLink: settings?.stripePaymentLink ?? null,
        zelle: settings?.zelle ?? null,
        venmo: settings?.venmo ?? null,
        paypal: settings?.paypal ?? null,
        cashApp: settings?.cashApp ?? null,
        squarePaymentLink: settings?.squarePaymentLink ?? null,
        bankTransfer: settings?.bankTransfer ?? null,
        check: settings?.check ?? null,
      },
    });
    return { created, document };
  });
  await recordInvoiceCreatedEvent(input.userId, invoice.created.id);
  return {
    invoice: invoice.created,
    document: invoice.document,
    hostedUrl: canonicalUrl(hostedInvoicePath(invoice.created.token)),
  };
}

export class InvoiceRecipientChangedError extends Error {
  readonly recipient: string;

  constructor(recipient: string) {
    super('The saved client email changed. Review the updated recipient before sending.');
    this.name = 'InvoiceRecipientChangedError';
    this.recipient = recipient;
  }
}

export async function sendHostedInvoice(input: {
  invoiceId: string;
  userId?: string;
  confirmedRecipient?: string;
  recurring?: boolean;
}) {
  const invoice = input.userId
    ? await prisma.hostedInvoice.findFirst({
        where: { id: input.invoiceId, userId: input.userId },
      })
    : await prisma.hostedInvoice.findUnique({ where: { id: input.invoiceId } });
  if (!invoice) throw new Error('Hosted invoice not found.');
  let recipient: Awaited<ReturnType<typeof resolveSavedClientRecipient>>;
  try {
    recipient = await resolveSavedClientRecipient({
      userId: invoice.userId,
      clientName: invoice.clientName,
      snapshotEmail: invoice.clientEmail,
      savedClientId: invoice.savedClientId,
    });
  } catch (error) {
    if (error instanceof SavedClientRecipientUnavailableError) throw error;
    throw error;
  }
  if (input.confirmedRecipient !== undefined && recipient.email !== input.confirmedRecipient) {
    throw new InvoiceRecipientChangedError(recipient.email);
  }
  const currentInvoice =
    invoice.clientEmail !== recipient.email || invoice.savedClientId !== recipient.savedClientId
      ? await prisma.hostedInvoice.update({
          where: { id: invoice.id },
          data: { clientEmail: recipient.email, savedClientId: recipient.savedClientId },
        })
      : invoice;
  const parsedDocument = documentSpecSchema.safeParse(currentInvoice.documentSpec);
  if (!parsedDocument.success) throw new Error('This hosted invoice is no longer valid.');
  const financials = await getHostedInvoiceFinancials(currentInvoice);
  const documentSpec = financials.document;
  assertInvoicePaymentInstructionsResolved({
    notes: financials.baseDocument.notes,
    instructions: financials.payments.instructions,
  });
  const issueDate = metaValue(documentSpec, 'Issue date');
  const dueDate = metaValue(documentSpec, 'Due date', 'the listed due date');
  const paymentTermsLabel =
    metaValue(documentSpec, 'Payment terms') ||
    invoicePaymentTermsLabel(paymentTermsDaysBetween(issueDate, dueDate) ?? 14);
  await preflightInvoicePdf({ invoiceNumber: currentInvoice.invoiceNumber, documentSpec });
  const paymentData = financials.payments;
  const senderName = storedInvoiceBusinessName({
    storedSenderName: currentInvoice.senderName,
    sourceDraft: currentInvoice.sourceDraft,
    documentSpec,
  });
  const hostedUrl = canonicalUrl(hostedInvoicePath(currentInvoice.token));
  const pdfUrl = canonicalUrl(hostedInvoicePath(currentInvoice.token, 'pdf'));
  const portal = await ensureClientPortal({
    userId: currentInvoice.userId,
    clientEmail: recipient.email,
    clientName: currentInvoice.clientName,
  });
  const usageReservation = await reserveTrialUsage(currentInvoice.userId, 'send', {
    alreadySent: currentInvoice.sentAt !== null,
  });
  try {
    await sendAcceptedEmail({
      to: recipient.email,
      ...invoiceEmail({
        senderName,
        clientName: currentInvoice.clientName,
        invoiceNumber: currentInvoice.invoiceNumber,
        amountCents: financials.totalCents,
        dueDate,
        paymentTermsLabel,
        hostedUrl,
        pdfUrl,
        portalUrl: portal.portalUrl,
        methods: paymentData.methods,
        paymentAmountCents: financials.paymentAmountCents,
        currency: financials.currency,
        paymentRequest: financials.paymentRequest,
        recurring: input.recurring,
        trialAttribution: usageReservation.reserved,
        language: currentInvoice.language === 'es' ? 'es' : 'en',
      }),
    });
  } catch (error) {
    await releaseTrialUsage(usageReservation);
    throw error;
  }
  const sentAt = new Date();
  await prisma.hostedInvoice.update({ where: { id: currentInvoice.id }, data: { sentAt } });
  try {
    await recordProductEvent(
      { event: 'invoice_sent', dedupeHint: currentInvoice.id },
      currentInvoice.userId,
    );
  } catch {
    // Invoice delivery must remain successful when telemetry is unavailable.
  }
  return {
    invoice: { ...currentInvoice, clientEmail: recipient.email },
    documentSpec,
    hostedUrl,
    pdfUrl,
    portalUrl: portal.portalUrl,
    sentAt,
  };
}
