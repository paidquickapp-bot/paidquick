// @polsia:user-owned — server-only store for Pro job photos and file attachments (permits,
// receipts) on invoices and estimates. Files live in DigitalOcean Spaces; rows in JobAttachment.
import 'server-only';

import {
  deleteSpacesObject,
  ReceiptStorageError,
  uploadSpacesImage,
  uploadSpacesPdf,
} from '@/lib/business/expense-receipts';
import {
  type JobAttachment,
  type JobAttachmentKind,
  type JobAttachmentLabel,
  type JobAttachmentTarget,
  MAX_JOB_ATTACHMENT_BYTES,
  MAX_JOB_ATTACHMENTS,
  toJobAttachmentLabel,
} from '@/lib/contracts/job-attachments';
import { prisma } from '@/lib/db';

export const JOB_ATTACHMENT_PREFIX = 'job-photos';

export class JobAttachmentLimitError extends Error {
  constructor() {
    super(
      `You can attach up to ${MAX_JOB_ATTACHMENTS} photos and files. Remove one to add another.`,
    );
    this.name = 'JobAttachmentLimitError';
  }
}

export class JobAttachmentFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'JobAttachmentFileError';
  }
}

interface Row {
  id: string;
  kind: string;
  url: string;
  label: string | null;
  caption: string | null;
  fileName: string | null;
  sizeBytes: number | null;
}

const PUBLIC_SELECT = {
  id: true,
  kind: true,
  url: true,
  label: true,
  caption: true,
  fileName: true,
  sizeBytes: true,
} as const;

export function toPublicAttachment(row: Row): JobAttachment {
  const kind: JobAttachmentKind = row.kind === 'file' ? 'file' : 'photo';
  return {
    id: row.id,
    kind,
    url: row.url,
    label: kind === 'photo' ? toJobAttachmentLabel(row.label) : null,
    caption: row.caption?.trim() ? row.caption.trim() : null,
    fileName: row.fileName,
    sizeBytes: row.sizeBytes,
  };
}

function ownerWhere(target: JobAttachmentTarget, userId?: string) {
  const owner =
    target.type === 'invoice'
      ? { invoiceId: target.id }
      : target.type === 'estimate'
        ? { estimateId: target.id }
        : { draftId: target.id };
  return userId ? { ...owner, userId } : owner;
}

/**
 * Moves the older before/after photos (HostedInvoicePhoto, max 4) of one invoice into
 * JobAttachment the first time the invoice is read. Best effort.
 */
async function migrateLegacyInvoicePhotos(invoiceId: string): Promise<void> {
  try {
    const legacy = await prisma.hostedInvoicePhoto.findMany({
      where: { invoiceId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });
    if (legacy.length === 0) return;
    await prisma.$transaction([
      ...legacy.map((row, index) =>
        prisma.jobAttachment.create({
          data: {
            userId: row.userId,
            invoiceId: row.invoiceId,
            kind: 'photo',
            url: row.url,
            key: row.key,
            label: row.label,
            mimeType: 'image/jpeg',
            position: index,
            createdAt: row.createdAt,
          },
        }),
      ),
      prisma.hostedInvoicePhoto.deleteMany({ where: { id: { in: legacy.map((row) => row.id) } } }),
    ]);
  } catch {
    // The legacy rows stay where they are; the next read tries again.
  }
}

/** Attachments for one invoice, estimate or draft in display order. Fail-safe: errors yield []. */
export async function listJobAttachments(
  target: JobAttachmentTarget,
  userId?: string,
): Promise<JobAttachment[]> {
  try {
    if (target.type === 'invoice') await migrateLegacyInvoicePhotos(target.id);
    const rows = await prisma.jobAttachment.findMany({
      where: ownerWhere(target, userId),
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      take: MAX_JOB_ATTACHMENTS * 2,
      select: PUBLIC_SELECT,
    });
    return rows.map(toPublicAttachment);
  } catch {
    return [];
  }
}

/** Attachment counts per invoice for the dashboard list (new + legacy rows). Fail-safe. */
export async function countJobAttachmentsByInvoice(
  userId: string,
  invoiceIds: string[],
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (invoiceIds.length === 0) return counts;
  try {
    const [rows, legacy] = await Promise.all([
      prisma.jobAttachment.groupBy({
        by: ['invoiceId'],
        where: { userId, invoiceId: { in: invoiceIds } },
        _count: { _all: true },
      }),
      prisma.hostedInvoicePhoto.groupBy({
        by: ['invoiceId'],
        where: { userId, invoiceId: { in: invoiceIds } },
        _count: { _all: true },
      }),
    ]);
    for (const row of [...rows, ...legacy]) {
      if (!row.invoiceId) continue;
      counts.set(row.invoiceId, (counts.get(row.invoiceId) ?? 0) + row._count._all);
    }
  } catch {
    // Counts are decoration only.
  }
  return counts;
}

/** True when the signed-in user owns the invoice or estimate a target points at. Drafts: always. */
export async function ownsJobAttachmentTarget(
  target: JobAttachmentTarget,
  userId: string,
): Promise<boolean> {
  if (target.type === 'draft') return true;
  if (target.type === 'invoice') {
    const invoice = await prisma.hostedInvoice.findFirst({
      where: { id: target.id, userId },
      select: { id: true },
    });
    return Boolean(invoice);
  }
  const estimate = await prisma.estimate.findFirst({
    where: { id: target.id, userId },
    select: { id: true },
  });
  return Boolean(estimate);
}

function pdfBuffer(data: string): Buffer {
  if (data.length % 4 === 1) throw new JobAttachmentFileError('The PDF data is invalid.');
  const buffer = Buffer.from(data, 'base64');
  if (buffer.length === 0) throw new JobAttachmentFileError('The PDF is empty.');
  if (buffer.length > MAX_JOB_ATTACHMENT_BYTES) {
    throw new JobAttachmentFileError('PDF files must be smaller than 8 MB.');
  }
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw new JobAttachmentFileError('This file is not a PDF. Attach a PDF, or add it as a photo.');
  }
  return buffer;
}

function pdfFileName(name: string): string {
  const base = name.replace(/\.[^./\\]+$/, '').trim() || 'attachment';
  return `${base.slice(0, 200)}.pdf`;
}

/** Uploads first, then records; a full target is refused before anything is uploaded. */
export async function addJobAttachment(input: {
  target: JobAttachmentTarget;
  userId: string;
  kind: JobAttachmentKind;
  file: { fileName: string; mimeType: string; data: string };
  label: JobAttachmentLabel | null;
  caption: string | null;
}): Promise<JobAttachment> {
  const where = ownerWhere(input.target, input.userId);
  const existing = await prisma.jobAttachment.count({ where });
  const legacy =
    input.target.type === 'invoice'
      ? await prisma.hostedInvoicePhoto.count({ where: { invoiceId: input.target.id } })
      : 0;
  if (existing + legacy >= MAX_JOB_ATTACHMENTS) throw new JobAttachmentLimitError();

  let uploaded: { url: string; key: string };
  let sizeBytes: number;
  let fileName: string;
  if (input.kind === 'file') {
    const buffer = pdfBuffer(input.file.data);
    sizeBytes = buffer.length;
    fileName = pdfFileName(input.file.fileName);
    uploaded = await uploadSpacesPdf(buffer, JOB_ATTACHMENT_PREFIX, {
      noun: 'file',
      Noun: 'File',
    });
  } else {
    sizeBytes = Math.floor((input.file.data.length * 3) / 4);
    fileName = input.file.fileName;
    uploaded = await uploadSpacesImage(
      {
        fileName: input.file.fileName,
        mimeType: input.file.mimeType as 'image/jpeg' | 'image/png' | 'image/webp',
        data: input.file.data,
      },
      JOB_ATTACHMENT_PREFIX,
      { noun: 'photo', Noun: 'Photo' },
    );
  }

  try {
    const row = await prisma.jobAttachment.create({
      data: {
        userId: input.userId,
        invoiceId: input.target.type === 'invoice' ? input.target.id : null,
        estimateId: input.target.type === 'estimate' ? input.target.id : null,
        draftId: input.target.type === 'draft' ? input.target.id : null,
        kind: input.kind,
        url: uploaded.url,
        key: uploaded.key,
        label: input.kind === 'photo' ? input.label : null,
        caption: input.caption?.trim() || null,
        fileName,
        mimeType: input.kind === 'file' ? 'application/pdf' : input.file.mimeType,
        sizeBytes,
        position: existing + legacy,
      },
      select: PUBLIC_SELECT,
    });
    return toPublicAttachment(row);
  } catch (error) {
    await deleteSpacesObject(uploaded.key, JOB_ATTACHMENT_PREFIX);
    throw error;
  }
}

/** Updates caption/label on an attachment the user owns. Returns null when it does not exist. */
export async function updateJobAttachment(input: {
  id: string;
  userId: string;
  caption?: string | null;
  label?: JobAttachmentLabel | null;
}): Promise<JobAttachment | null> {
  const row = await prisma.jobAttachment.findFirst({
    where: { id: input.id, userId: input.userId },
    select: { id: true, kind: true },
  });
  if (!row) return null;
  const updated = await prisma.jobAttachment.update({
    where: { id: row.id },
    data: {
      ...(input.caption !== undefined ? { caption: input.caption?.trim() || null } : {}),
      ...(input.label !== undefined && row.kind === 'photo' ? { label: input.label } : {}),
    },
    select: PUBLIC_SELECT,
  });
  return toPublicAttachment(updated);
}

/**
 * Removes one attachment the user owns. The stored file is deleted only when no other row (for
 * example the invoice an estimate became) still uses it. Returns false when it does not exist.
 */
export async function removeJobAttachment(input: { id: string; userId: string }): Promise<boolean> {
  const row = await prisma.jobAttachment.findFirst({
    where: { id: input.id, userId: input.userId },
    select: { id: true, key: true },
  });
  if (!row) return false;
  await prisma.jobAttachment.delete({ where: { id: row.id } });
  const stillUsed = await prisma.jobAttachment.count({ where: { key: row.key } });
  if (stillUsed === 0) await deleteSpacesObject(row.key, JOB_ATTACHMENT_PREFIX);
  return true;
}

/** Gives an editor draft's attachments to the invoice or estimate that was just saved. */
export async function claimDraftAttachments(input: {
  draftId: string | null | undefined;
  userId: string;
  owner: { invoiceId: string } | { estimateId: string };
}): Promise<void> {
  if (!input.draftId) return;
  try {
    await prisma.jobAttachment.updateMany({
      where: { draftId: input.draftId, userId: input.userId },
      data: { ...input.owner, draftId: null },
    });
  } catch {
    // The attachments stay on the draft; the invoice or estimate is still saved.
  }
}

/** Copies an estimate's attachments onto the invoice it became (shared files, new rows). */
export async function copyEstimateAttachmentsToInvoice(input: {
  estimateId: string;
  invoiceId: string;
  userId: string;
}): Promise<void> {
  try {
    const rows = await prisma.jobAttachment.findMany({
      where: { estimateId: input.estimateId, userId: input.userId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    });
    if (rows.length === 0) return;
    const already = await prisma.jobAttachment.count({ where: { invoiceId: input.invoiceId } });
    if (already > 0) return;
    await prisma.jobAttachment.createMany({
      data: rows.slice(0, MAX_JOB_ATTACHMENTS).map((row, index) => ({
        userId: row.userId,
        invoiceId: input.invoiceId,
        kind: row.kind,
        url: row.url,
        key: row.key,
        label: row.label,
        caption: row.caption,
        fileName: row.fileName,
        mimeType: row.mimeType,
        sizeBytes: row.sizeBytes,
        position: index,
      })),
    });
  } catch {
    // Conversion succeeds without attachments rather than failing.
  }
}

export { ReceiptStorageError };
