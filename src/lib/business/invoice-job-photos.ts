// @polsia:user-owned — server-only storage for Pro invoice job photos (DigitalOcean Spaces).
import 'server-only';

import { deleteSpacesObject, uploadSpacesImage } from '@/lib/business/expense-receipts';
import type { ExpenseReceiptPayload } from '@/lib/contracts/expenses';
import {
  type JobPhoto,
  type JobPhotoLabel,
  MAX_JOB_PHOTOS,
  toJobPhotoLabel,
} from '@/lib/contracts/invoice-job-photos';
import { prisma } from '@/lib/db';

export const JOB_PHOTO_PREFIX = 'job-photos';
const JOB_PHOTO_WORDS = { noun: 'photo', Noun: 'Photo' };

export class JobPhotoLimitError extends Error {
  constructor() {
    super(`An invoice can have up to ${MAX_JOB_PHOTOS} job photos. Remove one to add another.`);
    this.name = 'JobPhotoLimitError';
  }
}

function toPublic(row: { id: string; url: string; label: string | null }): JobPhoto {
  return { id: row.id, url: row.url, label: toJobPhotoLabel(row.label) };
}

/** Photos for one invoice in display order. Fail-safe: a storage or schema problem yields []. */
export async function listJobPhotos(invoiceId: string): Promise<JobPhoto[]> {
  try {
    const rows = await prisma.hostedInvoicePhoto.findMany({
      where: { invoiceId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      take: MAX_JOB_PHOTOS,
      select: { id: true, url: true, label: true },
    });
    return rows.map(toPublic);
  } catch {
    return [];
  }
}

/** Photo counts per invoice for the dashboard list. Fail-safe: errors yield an empty map. */
export async function countJobPhotosByInvoice(
  userId: string,
  invoiceIds: string[],
): Promise<Map<string, number>> {
  if (invoiceIds.length === 0) return new Map();
  try {
    const rows = await prisma.hostedInvoicePhoto.groupBy({
      by: ['invoiceId'],
      where: { userId, invoiceId: { in: invoiceIds } },
      _count: { _all: true },
    });
    return new Map(rows.map((row) => [row.invoiceId, row._count._all]));
  } catch {
    return new Map();
  }
}

/** Uploads first, then records; a full invoice is refused before anything is uploaded. */
export async function addJobPhoto(input: {
  invoiceId: string;
  userId: string;
  photo: ExpenseReceiptPayload;
  label: JobPhotoLabel | null;
}): Promise<JobPhoto> {
  const existing = await prisma.hostedInvoicePhoto.count({ where: { invoiceId: input.invoiceId } });
  if (existing >= MAX_JOB_PHOTOS) throw new JobPhotoLimitError();
  const uploaded = await uploadSpacesImage(input.photo, JOB_PHOTO_PREFIX, JOB_PHOTO_WORDS);
  try {
    const row = await prisma.hostedInvoicePhoto.create({
      data: {
        invoiceId: input.invoiceId,
        userId: input.userId,
        url: uploaded.url,
        key: uploaded.key,
        label: input.label,
        position: existing,
      },
      select: { id: true, url: true, label: true },
    });
    return toPublic(row);
  } catch (error) {
    await deleteSpacesObject(uploaded.key, JOB_PHOTO_PREFIX);
    throw error;
  }
}

/** Removes one photo the user owns. Returns false when it does not exist. */
export async function removeJobPhoto(input: {
  invoiceId: string;
  userId: string;
  photoId: string;
}): Promise<boolean> {
  const row = await prisma.hostedInvoicePhoto.findFirst({
    where: { id: input.photoId, invoiceId: input.invoiceId, userId: input.userId },
    select: { id: true, key: true },
  });
  if (!row) return false;
  await prisma.hostedInvoicePhoto.delete({ where: { id: row.id } });
  await deleteSpacesObject(row.key, JOB_PHOTO_PREFIX);
  return true;
}
