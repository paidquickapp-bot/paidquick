// @vitest-environment node
import { PDFDocument } from 'pdf-lib';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTable } from './referrals-fake-db';

function withCount(table: ReturnType<typeof createTable>) {
  return Object.assign(table, {
    async delete({ where }: { where: { id: string } }) {
      const index = table.rows.findIndex((row) => row.id === where.id);
      const [row] = table.rows.splice(index, 1);
      return row;
    },
    async deleteMany({ where }: { where: { id: { in: string[] } } }) {
      const before = table.rows.length;
      for (const id of where.id.in) {
        const index = table.rows.findIndex((row) => row.id === id);
        if (index >= 0) table.rows.splice(index, 1);
      }
      return { count: before - table.rows.length };
    },
    async createMany({ data }: { data: Record<string, unknown>[] }) {
      for (const row of data) await table.create({ data: row });
      return { count: data.length };
    },
    async groupByCount({ by, where }: { by: string[]; where: Record<string, unknown> }) {
      return table.groupBy({ by, where, _sum: {} });
    },
  });
}

function createDb() {
  const jobAttachment = withCount(createTable('att'));
  const hostedInvoicePhoto = withCount(createTable('legacy'));
  const groupByCount =
    (table: ReturnType<typeof withCount>) =>
    async ({ by, where }: { by: string[]; where: Record<string, unknown> }) => {
      const rows = await table.findMany({ where });
      const counts = new Map<string, number>();
      for (const row of rows) {
        const key = String(row[by[0] as string]);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      return [...counts.entries()].map(([key, count]) => ({
        [by[0] as string]: key,
        _count: { _all: count },
      }));
    };
  return {
    jobAttachment: { ...jobAttachment, groupBy: groupByCount(jobAttachment) },
    hostedInvoicePhoto: { ...hostedInvoicePhoto, groupBy: groupByCount(hostedInvoicePhoto) },
    hostedInvoice: createTable('invoice'),
    estimate: createTable('estimate'),
    async $transaction(operations: Promise<unknown>[]) {
      return Promise.all(operations);
    },
  };
}

const state = vi.hoisted(() => ({
  db: null as unknown as ReturnType<typeof createDb>,
  deleted: [] as string[],
  uploads: 0,
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/db', () => ({
  get prisma() {
    return state.db;
  },
}));
vi.mock('@/lib/business/expense-receipts', () => {
  class ReceiptStorageError extends Error {
    status = 502;
  }
  return {
    ReceiptStorageError,
    uploadSpacesImage: vi.fn(async () => {
      state.uploads += 1;
      return {
        url: `https://cdn.example.com/job-photos/p${state.uploads}.jpg`,
        key: `job-photos/p${state.uploads}.jpg`,
      };
    }),
    uploadSpacesPdf: vi.fn(async () => {
      state.uploads += 1;
      return {
        url: `https://cdn.example.com/job-photos/f${state.uploads}.pdf`,
        key: `job-photos/f${state.uploads}.pdf`,
      };
    }),
    getSpacesObject: vi.fn(async () => null),
    deleteSpacesObject: vi.fn(async (key: string) => {
      state.deleted.push(key);
    }),
  };
});

import {
  addJobAttachment,
  claimDraftAttachments,
  copyEstimateAttachmentsToInvoice,
  countJobAttachmentsByInvoice,
  JobAttachmentFileError,
  JobAttachmentLimitError,
  listJobAttachments,
  ownsJobAttachmentTarget,
  removeJobAttachment,
  updateJobAttachment,
} from '@/lib/business/job-attachments';
import { MAX_JOB_ATTACHMENTS } from '@/lib/contracts/job-attachments';

const JPEG = { fileName: 'fence.jpg', mimeType: 'image/jpeg', data: 'AAAA' };
const PDF = {
  fileName: 'permit.pdf',
  mimeType: 'application/pdf',
  data: Buffer.from('%PDF-1.4 test').toString('base64'),
};

beforeEach(() => {
  state.db = createDb();
  state.deleted = [];
  state.uploads = 0;
});

describe('job attachments', () => {
  it('adds photos and PDFs to a draft, then moves them to the saved invoice', async () => {
    const draft = { type: 'draft' as const, id: 'draft-123456' };
    await addJobAttachment({
      target: draft,
      userId: 'u1',
      kind: 'photo',
      file: JPEG,
      label: 'before',
      caption: '  Old fence  ',
    });
    await addJobAttachment({
      target: draft,
      userId: 'u1',
      kind: 'file',
      file: PDF,
      label: 'after',
      caption: null,
    });

    const onDraft = await listJobAttachments(draft, 'u1');
    expect(onDraft).toHaveLength(2);
    expect(onDraft[0]).toMatchObject({ kind: 'photo', label: 'before', caption: 'Old fence' });
    // Files never carry a before/after label.
    expect(onDraft[1]).toMatchObject({ kind: 'file', label: null, fileName: 'permit.pdf' });

    await claimDraftAttachments({ draftId: draft.id, userId: 'u1', owner: { invoiceId: 'inv1' } });
    expect(await listJobAttachments(draft, 'u1')).toHaveLength(0);
    expect(await listJobAttachments({ type: 'invoice', id: 'inv1' })).toHaveLength(2);
    expect((await countJobAttachmentsByInvoice('u1', ['inv1'])).get('inv1')).toBe(2);
  });

  it('does not claim another user’s draft', async () => {
    const draft = { type: 'draft' as const, id: 'draft-abcdefgh' };
    await addJobAttachment({
      target: draft,
      userId: 'u1',
      kind: 'photo',
      file: JPEG,
      label: null,
      caption: null,
    });
    await claimDraftAttachments({ draftId: draft.id, userId: 'u2', owner: { invoiceId: 'inv2' } });
    expect(await listJobAttachments({ type: 'invoice', id: 'inv2' })).toHaveLength(0);
  });

  it('refuses a non-PDF file and enforces the limit before uploading', async () => {
    await expect(
      addJobAttachment({
        target: { type: 'estimate', id: 'est1' },
        userId: 'u1',
        kind: 'file',
        file: { ...PDF, data: Buffer.from('not a pdf').toString('base64') },
        label: null,
        caption: null,
      }),
    ).rejects.toBeInstanceOf(JobAttachmentFileError);

    for (let i = 0; i < MAX_JOB_ATTACHMENTS; i += 1) {
      await addJobAttachment({
        target: { type: 'estimate', id: 'est1' },
        userId: 'u1',
        kind: 'photo',
        file: JPEG,
        label: null,
        caption: null,
      });
    }
    const uploadsBefore = state.uploads;
    await expect(
      addJobAttachment({
        target: { type: 'estimate', id: 'est1' },
        userId: 'u1',
        kind: 'photo',
        file: JPEG,
        label: null,
        caption: null,
      }),
    ).rejects.toBeInstanceOf(JobAttachmentLimitError);
    expect(state.uploads).toBe(uploadsBefore);
  });

  it('copies estimate attachments to the invoice and keeps shared files until the last row goes', async () => {
    const estimate = { type: 'estimate' as const, id: 'est9' };
    const photo = await addJobAttachment({
      target: estimate,
      userId: 'u1',
      kind: 'photo',
      file: JPEG,
      label: 'after',
      caption: 'Done',
    });
    await copyEstimateAttachmentsToInvoice({ estimateId: 'est9', invoiceId: 'inv9', userId: 'u1' });
    const onInvoice = await listJobAttachments({ type: 'invoice', id: 'inv9' });
    expect(onInvoice).toHaveLength(1);
    expect(onInvoice[0]).toMatchObject({ label: 'after', caption: 'Done', url: photo.url });

    // Copying twice does not duplicate.
    await copyEstimateAttachmentsToInvoice({ estimateId: 'est9', invoiceId: 'inv9', userId: 'u1' });
    expect(await listJobAttachments({ type: 'invoice', id: 'inv9' })).toHaveLength(1);

    await removeJobAttachment({ id: photo.id, userId: 'u1' });
    expect(state.deleted).toEqual([]); // the invoice still uses the file
    await removeJobAttachment({ id: onInvoice[0]?.id ?? '', userId: 'u1' });
    expect(state.deleted).toHaveLength(1);
  });

  it('updates captions and labels only for the owner', async () => {
    const item = await addJobAttachment({
      target: { type: 'invoice', id: 'inv3' },
      userId: 'u1',
      kind: 'photo',
      file: JPEG,
      label: null,
      caption: null,
    });
    expect(await updateJobAttachment({ id: item.id, userId: 'u2', caption: 'x' })).toBeNull();
    expect(
      await updateJobAttachment({
        id: item.id,
        userId: 'u1',
        caption: ' Back yard ',
        label: 'after',
      }),
    ).toMatchObject({
      caption: 'Back yard',
      label: 'after',
    });
    expect(await removeJobAttachment({ id: item.id, userId: 'u2' })).toBe(false);
  });

  it('moves older before/after photos into the new table on first read', async () => {
    await state.db.hostedInvoicePhoto.create({
      data: {
        invoiceId: 'inv-old',
        userId: 'u1',
        url: 'https://cdn.example.com/old.jpg',
        key: 'job-photos/old.jpg',
        label: 'before',
        position: 0,
      },
    });
    const items = await listJobAttachments({ type: 'invoice', id: 'inv-old' });
    expect(items).toEqual([
      expect.objectContaining({
        kind: 'photo',
        label: 'before',
        url: 'https://cdn.example.com/old.jpg',
      }),
    ]);
    expect(state.db.hostedInvoicePhoto.rows).toHaveLength(0);
  });

  it('checks ownership of invoice and estimate targets', async () => {
    await state.db.hostedInvoice.create({ data: { id: 'inv5', userId: 'u1' } });
    expect(await ownsJobAttachmentTarget({ type: 'invoice', id: 'inv5' }, 'u1')).toBe(true);
    expect(await ownsJobAttachmentTarget({ type: 'invoice', id: 'inv5' }, 'u2')).toBe(false);
    expect(await ownsJobAttachmentTarget({ type: 'estimate', id: 'nope' }, 'u1')).toBe(false);
  });
});

describe('appendJobAttachmentsToPdf', () => {
  it('adds a photo page, a file list and the attached PDF pages', async () => {
    const { appendJobAttachmentsToPdf } = await import('@/lib/business/job-attachments-pdf');
    const base = await PDFDocument.create();
    base.addPage([612, 792]);
    const baseBytes = await base.save();

    const attachedDoc = await PDFDocument.create();
    attachedDoc.addPage();
    attachedDoc.addPage();
    const attachedBytes = await attachedDoc.save();
    // 1×1 PNG
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    const fetchMock = vi.fn(async (url: string) =>
      url.endsWith('.png')
        ? new Response(png, { status: 200 })
        : new Response(attachedBytes, { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const out = await appendJobAttachmentsToPdf(
      baseBytes,
      [
        {
          id: 'a',
          kind: 'photo',
          url: 'https://cdn.example.com/a.png',
          label: 'before',
          caption: 'Old deck 🙂',
          fileName: 'a.jpg',
          sizeBytes: 10,
        },
        {
          id: 'b',
          kind: 'file',
          url: 'https://cdn.example.com/b.pdf',
          label: null,
          caption: 'Permit',
          fileName: 'b.pdf',
          sizeBytes: 10,
        },
      ],
      'es',
    );
    const result = await PDFDocument.load(out);
    // 1 invoice page + 1 photos/files page + 2 attached pages
    expect(result.getPageCount()).toBe(4);
    vi.unstubAllGlobals();
  });

  it('returns the original PDF when nothing can be added', async () => {
    const { appendJobAttachmentsToPdf } = await import('@/lib/business/job-attachments-pdf');
    const base = await PDFDocument.create();
    base.addPage();
    const bytes = await base.save();
    expect(await appendJobAttachmentsToPdf(bytes, [], 'en')).toBe(bytes);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 404 })),
    );
    const out = await appendJobAttachmentsToPdf(
      bytes,
      [
        {
          id: 'a',
          kind: 'photo',
          url: 'https://cdn.example.com/a.jpg',
          label: null,
          caption: null,
          fileName: null,
          sizeBytes: null,
        },
      ],
      'en',
    );
    expect(out).toBe(bytes);
    vi.unstubAllGlobals();
  });
});
