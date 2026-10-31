// @polsia:user-owned — successful-download ledger for invoice PDFs.
//
// Free invoice PDFs are unlimited. The monthly period rows are kept as a usage
// ledger for admin reporting; nothing here blocks a download any more.

import 'server-only';

import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { FREE_INVOICE_LIMIT_MESSAGE } from '@/lib/contracts/invoice-usage';
import { prisma } from '@/lib/db';

/** Historical free allowance, kept only for admin reporting of older periods. */
export const FREE_INVOICE_PDF_LIMIT = 3;
const RESERVATION_TTL_MS = 24 * 60 * 60 * 1000;

/** @deprecated Free invoice PDFs are unlimited; this error is no longer thrown. */
export class InvoicePdfUsageLimitError extends Error {
  constructor() {
    super(FREE_INVOICE_LIMIT_MESSAGE);
    this.name = 'InvoicePdfUsageLimitError';
  }
}

export class InvoicePdfUsageInProgressError extends Error {
  constructor() {
    super('This invoice PDF is already being delivered. Try again shortly.');
    this.name = 'InvoicePdfUsageInProgressError';
  }
}

export function invoiceUsageMonthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function normalizeInvoiceUsageEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function invoiceUsageIdentityForEmail(email: string): string {
  return `email:${createHash('sha256').update(normalizeInvoiceUsageEmail(email)).digest('hex')}`;
}

export function invoiceUsageIdentityForUser(userId: string): string {
  return `user:${userId}`;
}

type UsageIdentity = { identityKey: string; userId?: string };
type ReservationInput = UsageIdentity & { guestInvoiceSessionId?: string };

export type InvoicePdfUsage = {
  limit: number;
  used: number;
  reserved: number;
  remaining: number;
  periodKey: string;
};

export type InvoicePdfReservation = {
  status: 'reserved' | 'already_completed';
  reservationId: string;
  periodKey: string;
};

function usageResult(
  periodKey: string,
  generationCount: number,
  reservedCount: number,
): InvoicePdfUsage {
  return {
    limit: FREE_INVOICE_PDF_LIMIT,
    used: generationCount,
    reserved: reservedCount,
    remaining: Math.max(0, FREE_INVOICE_PDF_LIMIT - generationCount - reservedCount),
    periodKey,
  };
}

export async function getInvoicePdfUsage(
  identity: UsageIdentity,
  now = new Date(),
): Promise<InvoicePdfUsage> {
  const periodKey = invoiceUsageMonthKey(now);
  const row = await prisma.invoicePdfUsagePeriod.findUnique({
    where: { identityKey_periodKey: { identityKey: identity.identityKey, periodKey } },
    select: { generationCount: true, reservedCount: true },
  });
  return usageResult(periodKey, row?.generationCount ?? 0, row?.reservedCount ?? 0);
}

/** Compatibility helper for older callers; new request paths use reserve/finalize below. */
export async function consumeInvoicePdfUsage(
  identity: UsageIdentity,
  now = new Date(),
): Promise<InvoicePdfUsage> {
  const periodKey = invoiceUsageMonthKey(now);
  const used = await prisma.$transaction(
    async (transaction) => {
      const existing = await transaction.invoicePdfUsagePeriod.findUnique({
        where: { identityKey_periodKey: { identityKey: identity.identityKey, periodKey } },
        select: { id: true, generationCount: true },
      });
      if (!existing) {
        await transaction.invoicePdfUsagePeriod.create({
          data: {
            identityKey: identity.identityKey,
            userId: identity.userId,
            periodKey,
            generationCount: 1,
          },
        });
        return 1;
      }
      await transaction.invoicePdfUsagePeriod.update({
        where: { id: existing.id },
        data: { generationCount: { increment: 1 } },
      });
      return existing.generationCount + 1;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
  return usageResult(periodKey, used, 0);
}

function isRetryableTransactionError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === 'P2002' || error.code === 'P2034')
  );
}

/** Record a pending PDF delivery before rendering it. Free PDFs are unlimited. */
export async function reserveInvoicePdfUsage(
  input: ReservationInput,
  now = new Date(),
): Promise<InvoicePdfReservation> {
  const periodKey = invoiceUsageMonthKey(now);
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      return await prisma.$transaction(
        async (transaction) => {
          const existingDownload = input.guestInvoiceSessionId
            ? await transaction.invoicePdfDownload.findUnique({
                where: { guestInvoiceSessionId: input.guestInvoiceSessionId },
                select: { id: true, status: true, periodKey: true, reservedAt: true },
              })
            : null;

          if (existingDownload?.status === 'succeeded') {
            return {
              status: 'already_completed' as const,
              reservationId: existingDownload.id,
              periodKey: existingDownload.periodKey,
            };
          }

          if (
            (existingDownload?.status === 'reserved' || existingDownload?.status === 'held') &&
            now.getTime() - existingDownload.reservedAt.getTime() < RESERVATION_TTL_MS
          ) {
            if (existingDownload.status === 'held') {
              return {
                status: 'reserved' as const,
                reservationId: existingDownload.id,
                periodKey: existingDownload.periodKey,
              };
            }
            throw new InvoicePdfUsageInProgressError();
          }

          if (existingDownload?.status === 'reserved' || existingDownload?.status === 'held') {
            await releaseReservedSlot(transaction, existingDownload.periodKey, input.identityKey);
            await transaction.invoicePdfDownload.update({
              where: { id: existingDownload.id },
              data: { status: 'failed', completedAt: null },
            });
          }

          const period = await transaction.invoicePdfUsagePeriod.findUnique({
            where: { identityKey_periodKey: { identityKey: input.identityKey, periodKey } },
            select: { id: true, generationCount: true, reservedCount: true },
          });

          if (!period) {
            await transaction.invoicePdfUsagePeriod.create({
              data: {
                identityKey: input.identityKey,
                userId: input.userId,
                periodKey,
                reservedCount: 1,
              },
            });
          } else {
            const updated = await transaction.invoicePdfUsagePeriod.updateMany({
              where: {
                id: period.id,
                generationCount: period.generationCount,
                reservedCount: period.reservedCount,
              },
              data: { reservedCount: { increment: 1 } },
            });
            if (updated.count !== 1) {
              throw new Prisma.PrismaClientKnownRequestError('retry', {
                code: 'P2034',
                clientVersion: '6',
              });
            }
          }

          const download = existingDownload
            ? await transaction.invoicePdfDownload.update({
                where: { id: existingDownload.id },
                data: {
                  identityKey: input.identityKey,
                  userId: input.userId,
                  periodKey,
                  status: 'reserved',
                  reservedAt: now,
                  completedAt: null,
                },
                select: { id: true },
              })
            : await transaction.invoicePdfDownload.create({
                data: {
                  identityKey: input.identityKey,
                  userId: input.userId,
                  guestInvoiceSessionId: input.guestInvoiceSessionId,
                  periodKey,
                  status: 'reserved',
                  reservedAt: now,
                },
                select: { id: true },
              });

          return { status: 'reserved' as const, reservationId: download.id, periodKey };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof InvoicePdfUsageLimitError ||
        error instanceof InvoicePdfUsageInProgressError
      ) {
        throw error;
      }
      if (!isRetryableTransactionError(error) || attempt === 5) throw error;
    }
  }
  throw new Error('Invoice PDF usage reservation did not complete.');
}

export async function completeInvoicePdfUsage(
  reservationId: string,
  now = new Date(),
): Promise<void> {
  await prisma.$transaction(
    async (transaction) => {
      const download = await transaction.invoicePdfDownload.findUnique({
        where: { id: reservationId },
        select: {
          id: true,
          identityKey: true,
          periodKey: true,
          status: true,
          guestInvoiceSessionId: true,
        },
      });
      if (!download || download.status === 'failed') {
        throw new Error('Invoice PDF reservation not found.');
      }
      if (download.status === 'succeeded') return;

      const period = await transaction.invoicePdfUsagePeriod.findUnique({
        where: {
          identityKey_periodKey: {
            identityKey: download.identityKey,
            periodKey: download.periodKey,
          },
        },
        select: { id: true, reservedCount: true },
      });
      if (!period || period.reservedCount < 1) {
        throw new Error('Invoice PDF usage reservation is inconsistent.');
      }

      await transaction.invoicePdfUsagePeriod.update({
        where: { id: period.id },
        data: {
          reservedCount: { decrement: 1 },
          generationCount: { increment: 1 },
          lastSuccessfulDownloadAt: now,
        },
      });
      await transaction.invoicePdfDownload.update({
        where: { id: download.id },
        data: { status: 'succeeded', completedAt: now },
      });
      if (download.guestInvoiceSessionId) {
        await transaction.guestInvoiceSession.update({
          where: { id: download.guestInvoiceSessionId },
          data: { usageCountedAt: now },
        });
      }
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function holdInvoicePdfUsage(reservationId: string): Promise<void> {
  const updated = await prisma.invoicePdfDownload.updateMany({
    where: { id: reservationId, status: 'reserved' },
    data: { status: 'held' },
  });
  if (updated.count !== 1) throw new Error('Invoice PDF reservation could not be held.');
}

export async function releaseInvoicePdfUsage(reservationId: string): Promise<void> {
  await prisma.$transaction(
    async (transaction) => {
      const download = await transaction.invoicePdfDownload.findUnique({
        where: { id: reservationId },
        select: { id: true, identityKey: true, periodKey: true, status: true },
      });
      if (!download || !['reserved', 'held'].includes(download.status)) return;
      await releaseReservedSlot(transaction, download.periodKey, download.identityKey);
      await transaction.invoicePdfDownload.update({
        where: { id: download.id },
        data: { status: 'failed', completedAt: null },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

/** Record a real legacy guest retrieval without charging its already-counted slot. */
export async function recordLegacyGuestPdfRetrieval(
  input: { identityKey: string; guestInvoiceSessionId: string },
  now = new Date(),
): Promise<void> {
  await prisma.$transaction(
    async (transaction) => {
      const existing = await transaction.invoicePdfDownload.findUnique({
        where: { guestInvoiceSessionId: input.guestInvoiceSessionId },
        select: { id: true },
      });
      if (existing) return;

      const periodKey = invoiceUsageMonthKey(now);
      await transaction.invoicePdfUsagePeriod.updateMany({
        where: { identityKey: input.identityKey, periodKey },
        data: { lastSuccessfulDownloadAt: now },
      });
      await transaction.invoicePdfDownload.create({
        data: {
          identityKey: input.identityKey,
          guestInvoiceSessionId: input.guestInvoiceSessionId,
          periodKey,
          status: 'succeeded',
          reservedAt: now,
          completedAt: now,
        },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

async function releaseReservedSlot(
  transaction: Prisma.TransactionClient,
  periodKey: string,
  identityKey: string,
): Promise<void> {
  await transaction.invoicePdfUsagePeriod.updateMany({
    where: { identityKey, periodKey, reservedCount: { gt: 0 } },
    data: { reservedCount: { decrement: 1 } },
  });
}
