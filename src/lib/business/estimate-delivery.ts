// @polsia:user-owned — server-only estimate persistence, delivery, and conversion.
import 'server-only';

import { createHash, randomBytes } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { withTransientDatabaseRetry } from '@/lib/business/api-reliability';
import { canonicalUrl, hostedInvoicePath } from '@/lib/business/canonical-url';
import {
  changeOrderForTotals,
  discountOption,
  mergeChangeOrdersIntoDraft,
} from '@/lib/business/change-order';
import {
  buildEstimateDocument,
  canConvertEstimate,
  type EstimateDecision,
  type EstimateStatus,
  normalizeEstimateDocument,
  resolveEstimateDecision,
  resolveEstimateSenderName,
  withEstimateReference,
  withEstimateSenderName,
} from '@/lib/business/estimate';
import { projectEstimateDepositReportForResponse } from '@/lib/business/estimate-deposits';
import {
  buildInvoiceDocument,
  DEFAULT_INVOICE_EDITOR_OPTIONS,
  type InvoiceDraft,
  type InvoiceTemplate,
} from '@/lib/business/invoice';
import {
  formatInvoiceNumber,
  nextUnusedInvoiceSequence,
  normalizeInvoiceDefaults,
} from '@/lib/business/invoice-defaults';
import { normalizeLateFeePolicy } from '@/lib/business/invoice-late-fees';
import { isInvoiceTemplate } from '@/lib/business/invoice-templates';
import { releaseTrialUsage, reserveTrialUsage } from '@/lib/business/pro-trial-usage';
import { recordInvoiceCreatedEvent } from '@/lib/business/product-events';
import {
  resolveSavedClientLanguage,
  resolveSavedClientRecipient,
  SavedClientRecipientUnavailableError,
} from '@/lib/business/saved-client-recipient';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import type { EstimateCreateRequest } from '@/lib/contracts/estimate';
import { estimateDraftSchema, estimateStatusSchema } from '@/lib/contracts/estimate';
import { prisma } from '@/lib/db';
import { sendAcceptedEmail } from '@/lib/email/delivery';
import { estimateEmail } from '@/lib/email/templates';
import { documentSpecSchema } from '@/lib/pdf/schema';

function createToken(): string {
  return randomBytes(32).toString('base64url');
}

function _dateMeta(
  documentSpec: { meta?: Array<{ label: string; value: string }> },
  label: string,
) {
  return documentSpec.meta?.find((row) => row.label === label)?.value ?? 'Not set';
}

function parseStoredDraft(value: unknown): { draft: InvoiceDraft; template: InvoiceTemplate } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Stored estimate draft is invalid.');
  }
  const stored = value as { draft?: unknown; template?: unknown };
  const draft = estimateDraftSchema.parse(stored.draft);
  if (!isInvoiceTemplate(stored.template)) {
    throw new Error('Stored estimate template is invalid.');
  }
  return { draft, template: stored.template };
}

function statusOf(value: string): EstimateStatus {
  return estimateStatusSchema.parse(value);
}

export function reviewUrl(token: string): string {
  return canonicalUrl(`/estimate/${token}`);
}

export async function createEstimate(input: {
  userId: string;
  senderName: string;
  request: EstimateCreateRequest;
  idempotencyKey?: string;
}) {
  const payloadHash = createHash('sha256').update(JSON.stringify(input.request)).digest('hex');
  if (input.idempotencyKey) {
    const existing = await existingEstimateForRequest(input, payloadHash);
    if (existing) {
      const stored = parseStoredDraft(existing.estimate.draft);
      const document = buildEstimateDocument(stored.draft, stored.template);
      return { ...existing, document, reviewUrl: reviewUrl(existing.estimate.token) };
    }
  }
  const recipient = await withTransientDatabaseRetry(() =>
    resolveSavedClientRecipient({
      userId: input.userId,
      clientName: input.request.draft.clientName,
      snapshotEmail: input.request.clientEmail,
      savedClientId: input.request.savedClientId,
    }),
  );
  const language =
    input.request.language ??
    (await resolveSavedClientLanguage({
      userId: input.userId,
      savedClientId: recipient.savedClientId,
    }));
  const create = () =>
    prisma.$transaction(
      async (transaction) => {
        const defaultsRow = await transaction.invoiceDefaults.upsert({
          where: { userId: input.userId },
          create: { userId: input.userId },
          update: {},
        });
        const defaults = normalizeInvoiceDefaults(defaultsRow);
        const estimates = await transaction.estimate.findMany({
          where: { userId: input.userId },
          select: { estimateNumber: true },
        });
        const sequence = nextUnusedInvoiceSequence(
          defaults.estimateNumberPrefix,
          estimates.map((estimate) => estimate.estimateNumber),
          defaults.estimateNextSequence,
        );
        const estimateNumber = formatInvoiceNumber(defaults.estimateNumberPrefix, sequence);
        const draft = { ...input.request.draft, invoiceNumber: estimateNumber };
        const document = buildEstimateDocument(draft, input.request.template, {
          depositCents: input.request.depositCents,
        });
        await transaction.invoiceDefaults.update({
          where: { userId: input.userId },
          data: {
            estimateNumberPrefix: defaults.estimateNumberPrefix,
            estimateNextSequence: sequence + 1,
          },
        });
        const estimate = await transaction.estimate.create({
          data: {
            userId: input.userId,
            status: 'draft',
            estimateNumber,
            senderName: resolveEstimateSenderName(draft.businessName, input.senderName),
            clientName: draft.clientName.trim(),
            clientEmail: recipient.email,
            savedClientId: recipient.savedClientId,
            language,
            token: createToken(),
            draft: { draft, template: input.request.template },
            documentSpec: document.documentSpec,
            depositCents: input.request.depositCents ?? null,
          },
        });
        if (input.idempotencyKey) {
          await transaction.estimateCreationRequest.create({
            data: {
              idempotencyKey: input.idempotencyKey,
              userId: input.userId,
              estimateId: estimate.id,
              payloadHash,
            },
          });
        }
        return { estimate, document };
      },
      { isolationLevel: 'Serializable' },
    );
  let estimate: Awaited<ReturnType<typeof prisma.estimate.create>>;
  let document: ReturnType<typeof buildEstimateDocument>;
  try {
    const created = await withTransientDatabaseRetry(create);
    estimate = created.estimate;
    document = created.document;
  } catch (error) {
    if (input.idempotencyKey) {
      try {
        const existing = await existingEstimateForRequest(input, payloadHash);
        if (existing) {
          const stored = parseStoredDraft(existing.estimate.draft);
          document = buildEstimateDocument(stored.draft, stored.template);
          return { ...existing, document, reviewUrl: reviewUrl(existing.estimate.token) };
        }
      } catch (lookupError) {
        if (lookupError instanceof EstimateIdempotencyConflictError) throw lookupError;
      }
    }
    throw error;
  }
  return { estimate, document, reviewUrl: reviewUrl(estimate.token) };
}

export class EstimateIdempotencyConflictError extends Error {
  constructor() {
    super('The estimate request key was already used for different estimate details.');
    this.name = 'EstimateIdempotencyConflictError';
  }
}

async function existingEstimateForRequest(
  input: { userId: string; idempotencyKey?: string },
  payloadHash: string,
) {
  if (!input.idempotencyKey) return null;
  const request = await withTransientDatabaseRetry(() =>
    prisma.estimateCreationRequest.findUnique({ where: { idempotencyKey: input.idempotencyKey } }),
  );
  if (!request) return null;
  if (request.userId !== input.userId || request.payloadHash !== payloadHash) {
    throw new EstimateIdempotencyConflictError();
  }
  const estimate = await withTransientDatabaseRetry(() =>
    prisma.estimate.findFirst({ where: { id: request.estimateId, userId: input.userId } }),
  );
  if (!estimate) throw new Error('The saved estimate request is incomplete.');
  return { estimate };
}

export async function updateEstimate(input: {
  id: string;
  userId: string;
  request: EstimateCreateRequest;
}) {
  const current = await prisma.estimate.findFirst({
    where: { id: input.id, userId: input.userId },
  });
  if (!current) return { kind: 'missing' as const };
  if (statusOf(current.status) !== 'draft') return { kind: 'locked' as const, estimate: current };
  const draft = { ...input.request.draft, invoiceNumber: current.estimateNumber };
  const document = buildEstimateDocument(draft, input.request.template, {
    depositCents: input.request.depositCents,
  });
  const recipient = await resolveSavedClientRecipient({
    userId: input.userId,
    clientName: draft.clientName,
    snapshotEmail: input.request.clientEmail,
    savedClientId: input.request.savedClientId,
  });
  const estimate = await prisma.estimate.update({
    where: { id: current.id },
    data: {
      senderName: resolveEstimateSenderName(draft.businessName, current.senderName),
      clientName: draft.clientName.trim(),
      clientEmail: recipient.email,
      savedClientId: recipient.savedClientId,
      language: input.request.language ?? current.language,
      draft: { draft, template: input.request.template },
      documentSpec: document.documentSpec,
      depositCents: input.request.depositCents ?? null,
    },
  });
  return { kind: 'updated' as const, estimate, document, reviewUrl: reviewUrl(estimate.token) };
}

export function projectEstimate(
  estimate: {
    id: string;
    status: string;
    estimateNumber: string;
    senderName: string;
    clientName: string;
    clientEmail: string;
    savedClientId: string | null;
    token: string;
    draft: unknown;
    documentSpec: unknown;
    depositCents: number | null;
    sentAt: Date | null;
    firstViewedAt: Date | null;
    acceptedAt: Date | null;
    rejectedAt: Date | null;
    decisionAt: Date | null;
    convertedAt: Date | null;
    createdAt: Date;
    convertedHostedInvoiceId: string | null;
    language?: string;
  },
  convertedHostedUrl: string | null = null,
  depositReport: Parameters<typeof projectEstimateDepositReportForResponse>[0] = null,
) {
  const document = normalizeEstimateDocument(
    documentSpecSchema.parse(estimate.documentSpec),
    estimate.estimateNumber,
  );
  const stored = parseStoredDraft(estimate.draft);
  const senderName = resolveEstimateSenderName(stored.draft.businessName, estimate.senderName);
  const language: DocumentLanguage = estimate.language === 'es' ? 'es' : 'en';
  return {
    id: estimate.id,
    estimateNumber: estimate.estimateNumber,
    clientName: estimate.clientName,
    clientEmail: estimate.clientEmail,
    savedClientId: estimate.savedClientId,
    recipientSource: estimate.savedClientId ? 'saved_client' : 'document_snapshot',
    createdAt: estimate.createdAt.toISOString(),
    sentAt: estimate.sentAt?.toISOString() ?? null,
    firstViewedAt: estimate.firstViewedAt?.toISOString() ?? null,
    acceptedAt: estimate.acceptedAt?.toISOString() ?? null,
    rejectedAt: estimate.rejectedAt?.toISOString() ?? null,
    decisionAt: estimate.decisionAt?.toISOString() ?? null,
    convertedAt: estimate.convertedAt?.toISOString() ?? null,
    status: statusOf(estimate.status),
    language,
    totalCents: document.totalCents ?? 0,
    depositCents: estimate.depositCents,
    reviewUrl: reviewUrl(estimate.token),
    convertedHostedInvoiceId: estimate.convertedHostedInvoiceId,
    convertedHostedInvoiceNumber: null,
    convertedHostedInvoiceSentAt: null,
    convertedHostedUrl,
    depositReport: projectEstimateDepositReportForResponse(depositReport),
    draft: stored.draft,
    template: stored.template,
    senderName,
    documentSpec: withEstimateSenderName(document, senderName),
  };
}

export async function projectOwnerEstimate(
  estimate: Parameters<typeof projectEstimate>[0] & { userId: string },
) {
  const [converted, depositReport] = await Promise.all([
    estimate.convertedHostedInvoiceId
      ? prisma.hostedInvoice.findFirst({
          where: { id: estimate.convertedHostedInvoiceId, userId: estimate.userId },
          select: { token: true, invoiceNumber: true, sentAt: true },
        })
      : null,
    prisma.estimateDepositReport.findUnique({ where: { estimateId: estimate.id } }),
  ]);
  return {
    ...projectEstimate(
      estimate,
      converted?.sentAt ? canonicalUrl(hostedInvoicePath(converted.token)) : null,
      depositReport,
    ),
    convertedHostedInvoiceNumber: converted?.invoiceNumber ?? null,
    convertedHostedInvoiceSentAt: converted?.sentAt?.toISOString() ?? null,
  };
}

export async function sendEstimate(input: {
  id: string;
  userId: string;
  confirmedRecipient: string;
}) {
  const estimate = await prisma.estimate.findFirst({
    where: { id: input.id, userId: input.userId },
  });
  if (!estimate) return { kind: 'missing' as const };
  let recipient: Awaited<ReturnType<typeof resolveSavedClientRecipient>>;
  try {
    recipient = await resolveSavedClientRecipient({
      userId: input.userId,
      clientName: estimate.clientName,
      snapshotEmail: estimate.clientEmail,
      savedClientId: estimate.savedClientId,
    });
  } catch (error) {
    if (error instanceof SavedClientRecipientUnavailableError)
      return { kind: 'recipient-unavailable' as const, message: error.message };
    throw error;
  }
  if (recipient.email !== input.confirmedRecipient) {
    return { kind: 'recipient-changed' as const, recipient: recipient.email };
  }
  const currentEstimate =
    estimate.clientEmail !== recipient.email || estimate.savedClientId !== recipient.savedClientId
      ? await prisma.estimate.update({
          where: { id: estimate.id },
          data: { clientEmail: recipient.email, savedClientId: recipient.savedClientId },
        })
      : estimate;
  if (statusOf(currentEstimate.status) === 'draft') {
    const document = documentSpecSchema.parse(currentEstimate.documentSpec);
    const reservation = await reserveTrialUsage(input.userId, 'send');
    try {
      await sendEstimateEmail(currentEstimate, document, reservation.reserved);
    } catch (error) {
      await releaseTrialUsage(reservation);
      throw error;
    }
  } else if (statusOf(currentEstimate.status) !== 'sent' || !currentEstimate.sentAt) {
    return { kind: 'invalid' as const };
  } else {
    // Sending again is deliberately allowed so a lost client email can be retried, and it does
    // not use another trial send.
    const document = documentSpecSchema.parse(currentEstimate.documentSpec);
    const reservation = await reserveTrialUsage(input.userId, 'send', { alreadySent: true });
    try {
      await sendEstimateEmail(currentEstimate, document, reservation.reserved);
    } catch (error) {
      await releaseTrialUsage(reservation);
      throw error;
    }
  }
  const sentAt = new Date();
  const updated = await withTransientDatabaseRetry(() =>
    prisma.estimate.update({
      where: { id: currentEstimate.id },
      data: { status: 'sent', sentAt },
    }),
  );
  return {
    kind: 'sent' as const,
    estimate: updated,
    sentAt,
    reviewUrl: reviewUrl(updated.token),
  };
}

async function sendEstimateEmail(
  estimate: {
    senderName: string;
    clientName: string;
    clientEmail: string;
    estimateNumber: string;
    token: string;
    depositCents: number | null;
    language: string;
  },
  document: { totalCents?: number },
  trialAttribution: boolean,
) {
  await sendAcceptedEmail({
    to: estimate.clientEmail,
    ...estimateEmail({
      senderName: estimate.senderName,
      clientName: estimate.clientName,
      estimateNumber: estimate.estimateNumber,
      amountCents: document.totalCents ?? 0,
      depositCents: estimate.depositCents,
      reviewUrl: reviewUrl(estimate.token),
      trialAttribution,
      language: estimate.language === 'es' ? 'es' : 'en',
    }),
  });
}

export async function markEstimateViewed(token: string) {
  const estimate = await prisma.estimate.findUnique({ where: { token } });
  if (!estimate || !estimate.sentAt) return null;
  if (!estimate.firstViewedAt) {
    return prisma.estimate.update({
      where: { id: estimate.id },
      data: { firstViewedAt: new Date() },
    });
  }
  return estimate;
}

export async function acceptEstimateWithoutDeposit(token: string) {
  return decideEstimate(token, 'accepted');
}

export async function decideEstimate(token: string, decision: EstimateDecision) {
  const estimate = await prisma.estimate.findUnique({ where: { token } });
  if (!estimate || !estimate.sentAt) return { kind: 'missing' as const };

  const currentStatus = statusOf(estimate.status);
  if (!resolveEstimateDecision(currentStatus, decision)) {
    return { kind: 'already' as const, estimate };
  }

  const decisionAt = new Date();
  const updated = await prisma.estimate.updateMany({
    where: { id: estimate.id, status: 'sent' },
    data:
      decision === 'accepted'
        ? { status: 'accepted', acceptedAt: decisionAt, rejectedAt: null, decisionAt }
        : { status: 'rejected', rejectedAt: decisionAt, acceptedAt: null, decisionAt },
  });
  const current = await prisma.estimate.findUnique({ where: { id: estimate.id } });
  return updated.count > 0
    ? { kind: decision as 'accepted' | 'rejected', estimate: current, decisionAt }
    : { kind: 'already' as const, estimate: current };
}

export async function convertEstimate(input: { id: string; userId: string }) {
  const current = await prisma.estimate.findFirst({
    where: { id: input.id, userId: input.userId },
  });
  if (!current) return { kind: 'missing' as const };
  if (current.convertedHostedInvoiceId) {
    const invoice = await prisma.hostedInvoice.findUnique({
      where: { id: current.convertedHostedInvoiceId },
    });
    if (invoice) return { kind: 'converted' as const, estimate: current, invoice };
  }
  if (!canConvertEstimate(statusOf(current.status)) || statusOf(current.status) !== 'accepted') {
    return { kind: 'conflict' as const };
  }
  const stored = parseStoredDraft(current.draft);
  const recipient = await resolveSavedClientRecipient({
    userId: input.userId,
    clientName: current.clientName,
    snapshotEmail: current.clientEmail,
    savedClientId: current.savedClientId,
  });
  const senderName = resolveEstimateSenderName(stored.draft.businessName, current.senderName);
  const settings = await prisma.invoicePaymentSettings.findUnique({
    where: { userId: input.userId },
  });
  let result: {
    invoice: Awaited<ReturnType<typeof prisma.hostedInvoice.create>>;
    estimate: Awaited<ReturnType<typeof prisma.estimate.findUniqueOrThrow>>;
  };
  try {
    result = await withTransientDatabaseRetry(() =>
      prisma.$transaction(
        async (transaction) => {
          const defaultsRow = await transaction.invoiceDefaults.upsert({
            where: { userId: input.userId },
            create: { userId: input.userId },
            update: {},
          });
          const defaults = normalizeInvoiceDefaults(defaultsRow);
          const existingInvoices = await transaction.hostedInvoice.findMany({
            where: { userId: input.userId },
            select: { invoiceNumber: true },
          });
          const sequence = nextUnusedInvoiceSequence(
            defaults.numberPrefix,
            existingInvoices.map((row) => row.invoiceNumber),
            defaults.nextSequence,
          );
          const invoiceNumber = formatInvoiceNumber(defaults.numberPrefix, sequence);
          // Pro change orders the client approved become extra invoice lines.
          const approvedChangeOrderRows = await transaction.changeOrder.findMany({
            where: { estimateId: current.id, userId: input.userId, status: 'approved' },
            orderBy: { createdAt: 'asc' },
          });
          const approvedChangeOrders = approvedChangeOrderRows.map(changeOrderForTotals);
          const merged = mergeChangeOrdersIntoDraft(
            { ...stored.draft, invoiceNumber },
            approvedChangeOrders,
          );
          const invoiceDraft = merged.draft;
          const discount = discountOption(merged.discountCents);
          const document = buildInvoiceDocument(invoiceDraft, stored.template, undefined, {
            ...DEFAULT_INVOICE_EDITOR_OPTIONS,
            discount,
          });
          const documentSpec = withEstimateReference(document.documentSpec, current.estimateNumber);
          const lateFeePolicy = normalizeLateFeePolicy(defaults);

          await transaction.invoiceDefaults.update({
            where: { userId: input.userId },
            data: { nextSequence: sequence + 1 },
          });
          const invoice = await transaction.hostedInvoice.create({
            data: {
              token: createToken(),
              userId: input.userId,
              senderName,
              clientName: current.clientName,
              clientEmail: recipient.email,
              savedClientId: recipient.savedClientId,
              language: current.language === 'es' ? 'es' : 'en',
              invoiceNumber,
              documentSpec,
              sourceDraft: {
                draft: invoiceDraft,
                template: stored.template,
                options: { currency: 'USD', discount, logoDataUrl: null },
                estimateReference: current.estimateNumber,
              } as unknown as Prisma.InputJsonValue,
              lateFeeEnabled: lateFeePolicy.lateFeeEnabled,
              lateFeeDays: lateFeePolicy.lateFeeDays,
            },
          });
          await transaction.invoicePaymentInstructions.create({
            data: {
              invoiceId: invoice.id,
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
          const confirmedDeposit =
            current.depositCents === null
              ? null
              : await transaction.estimateDepositReport.findFirst({
                  where: {
                    estimateId: current.id,
                    userId: input.userId,
                    status: 'confirmed',
                  },
                });
          if (
            confirmedDeposit &&
            current.depositCents !== null &&
            confirmedDeposit.reportedAmountCents === current.depositCents
          ) {
            const owner = await transaction.user.findUnique({
              where: { id: input.userId },
              select: { email: true },
            });
            if (!owner) throw new Error('Estimate owner is unavailable.');
            await transaction.invoicePaymentReport.create({
              data: {
                invoiceId: invoice.id,
                userId: input.userId,
                ownerEmail: owner.email,
                clientEmail: recipient.email,
                reportedAmountCents: confirmedDeposit.reportedAmountCents,
                method: confirmedDeposit.method,
                note: confirmedDeposit.note,
                status: 'confirmed',
                reportedAt: confirmedDeposit.reportedAt,
                confirmedAt: confirmedDeposit.confirmedAt ?? new Date(),
              },
            });
          }
          // Confirmed change order deposits are credited on the new invoice, like the estimate
          // deposit, so the client is never asked to pay them twice.
          const changeOrdersWithDeposit = approvedChangeOrderRows.filter(
            (row) => row.depositCents != null,
          );
          if (changeOrdersWithDeposit.length > 0) {
            const confirmedChangeOrderDeposits =
              await transaction.changeOrderDepositReport.findMany({
                where: {
                  changeOrderId: { in: changeOrdersWithDeposit.map((row) => row.id) },
                  userId: input.userId,
                  status: 'confirmed',
                },
              });
            const owner = confirmedChangeOrderDeposits.length
              ? await transaction.user.findUnique({
                  where: { id: input.userId },
                  select: { email: true },
                })
              : null;
            for (const report of confirmedChangeOrderDeposits) {
              const changeOrder = changeOrdersWithDeposit.find(
                (row) => row.id === report.changeOrderId,
              );
              if (!changeOrder || changeOrder.depositCents !== report.reportedAmountCents) continue;
              if (!owner) throw new Error('Estimate owner is unavailable.');
              const label = `Change order ${changeOrder.number} deposit`;
              await transaction.invoicePaymentReport.create({
                data: {
                  invoiceId: invoice.id,
                  userId: input.userId,
                  ownerEmail: owner.email,
                  clientEmail: recipient.email,
                  reportedAmountCents: report.reportedAmountCents,
                  method: report.method,
                  note: report.note ? `${label}: ${report.note}` : label,
                  status: 'confirmed',
                  reportedAt: report.reportedAt,
                  confirmedAt: report.confirmedAt ?? new Date(),
                },
              });
            }
          }
          const updated = await transaction.estimate.updateMany({
            where: {
              id: current.id,
              userId: input.userId,
              status: 'accepted',
              convertedHostedInvoiceId: null,
            },
            data: {
              status: 'converted',
              convertedAt: new Date(),
              convertedHostedInvoiceId: invoice.id,
            },
          });
          if (updated.count === 0) throw new Error('Estimate was converted concurrently.');
          return {
            invoice,
            estimate: await transaction.estimate.findUniqueOrThrow({ where: { id: current.id } }),
          };
        },
        { isolationLevel: 'Serializable' },
      ),
    );
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('converted concurrently')) throw error;
    const convertedEstimate = await prisma.estimate.findFirst({
      where: { id: input.id, userId: input.userId },
    });
    if (!convertedEstimate?.convertedHostedInvoiceId) throw error;
    const invoice = await prisma.hostedInvoice.findUnique({
      where: { id: convertedEstimate.convertedHostedInvoiceId },
    });
    if (!invoice) throw error;
    result = { estimate: convertedEstimate, invoice };
  }
  await recordInvoiceCreatedEvent(input.userId, result.invoice.id);
  return { kind: 'converted' as const, estimate: result.estimate, invoice: result.invoice };
}
