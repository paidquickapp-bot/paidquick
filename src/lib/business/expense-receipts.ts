// @polsia:user-owned — server-only R2 receipt adapter for Pro expenses.
import 'server-only';

import { randomUUID } from 'node:crypto';
import { AwsClient } from 'aws4fetch';
import type { ExpenseReceiptPayload } from '@/lib/contracts/expenses';

export const MAX_RECEIPT_BYTES = 8 * 1024 * 1024;

export class ReceiptStorageError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 502) {
    super(message);
    this.name = 'ReceiptStorageError';
    this.code = code;
    this.status = status;
  }
}

interface UploadedReceipt {
  url: string;
  key: string;
}

interface SpacesConfig {
  client: AwsClient;
  endpoint: string;
  publicBase: string;
}

/** Wording for errors, so job photos and receipts each read naturally. */
export interface ImageNoun {
  /** lower-case, e.g. 'receipt' */
  noun: string;
  /** capitalized, e.g. 'Receipt' */
  Noun: string;
}

const RECEIPT_NOUN: ImageNoun = { noun: 'receipt', Noun: 'Receipt' };

function spacesConfig(words: ImageNoun = RECEIPT_NOUN): SpacesConfig {
  const key = process.env.SPACES_KEY?.trim();
  const secret = process.env.SPACES_SECRET?.trim();
  const bucket = process.env.SPACES_BUCKET?.trim();
  const region = process.env.SPACES_REGION?.trim() || 'nyc3';
  if (!key || !secret || !bucket) {
    throw new ReceiptStorageError(
      'storage_not_configured',
      `${words.Noun} storage is not configured for this deployment.`,
      503,
    );
  }
  const endpoint = `https://${bucket}.${region}.digitaloceanspaces.com`;
  const publicBase = (process.env.SPACES_PUBLIC_URL?.trim() || endpoint).replace(/\/+$/, '');
  return {
    client: new AwsClient({ accessKeyId: key, secretAccessKey: secret, service: 's3', region }),
    endpoint,
    publicBase,
  };
}

function extension(fileName: string): string {
  return fileName.toLowerCase().split('.').pop() ?? '';
}

function validateReceiptPayload(
  payload: ExpenseReceiptPayload,
  words: ImageNoun = RECEIPT_NOUN,
): Buffer {
  const allowedExtensions: Record<string, string> = {
    'image/jpeg': 'jpg|jpeg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/webp': 'webp',
  };
  const expectedExtensions = allowedExtensions[payload.mimeType];
  const suffix = extension(payload.fileName);
  if (!expectedExtensions || !new RegExp(`^(?:${expectedExtensions})$`).test(suffix)) {
    throw new ReceiptStorageError(
      'unsupported_image_format',
      `Use a JPG, PNG, GIF, or WebP ${words.noun} image. HEIC and HEIF are not supported.`,
      400,
    );
  }
  if (payload.data.length % 4 === 1 || !/^[A-Za-z0-9+/]*={0,2}$/.test(payload.data)) {
    throw new ReceiptStorageError(
      'malformed_multipart',
      `The ${words.noun} image data is invalid.`,
      400,
    );
  }
  const buffer = Buffer.from(payload.data, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_RECEIPT_BYTES) {
    throw new ReceiptStorageError(
      'file_too_large',
      `${words.Noun} images must be smaller than 8 MB.`,
      413,
    );
  }
  return buffer;
}

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

/**
 * Uploads one validated image to Spaces under `<prefix>/<yyyy-mm>/<uuid>.<ext>` with a public-read
 * ACL. Shared by expense receipts and Pro invoice job photos.
 */
export async function uploadSpacesImage(
  payload: ExpenseReceiptPayload,
  prefix: string,
  words: ImageNoun = RECEIPT_NOUN,
): Promise<UploadedReceipt> {
  const buffer = validateReceiptPayload(payload, words);
  const { client, endpoint, publicBase } = spacesConfig(words);
  const ext = EXTENSION_BY_MIME[payload.mimeType] ?? extension(payload.fileName);
  const key = `${prefix}/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;

  let response: Response;
  try {
    response = await client.fetch(`${endpoint}/${key}`, {
      method: 'PUT',
      headers: {
        'content-type': payload.mimeType,
        'x-amz-acl': 'public-read',
        'cache-control': 'public, max-age=31536000, immutable',
      },
      body: new Uint8Array(buffer),
    });
  } catch {
    throw new ReceiptStorageError('upload_failed', `${words.Noun} upload failed.`);
  }
  if (!response.ok) {
    throw new ReceiptStorageError(
      'upload_failed',
      `${words.Noun} upload failed.`,
      response.status >= 400 && response.status < 500 ? response.status : 502,
    );
  }
  return { url: `${publicBase}/${key}`, key };
}

/**
 * Uploads an already-validated PDF to Spaces under `<prefix>/<yyyy-mm>/<uuid>.pdf` (public-read,
 * shown inline). Used for Pro job attachments such as permits and receipts.
 */
export async function uploadSpacesPdf(
  buffer: Buffer,
  prefix: string,
  words: ImageNoun = { noun: 'file', Noun: 'File' },
): Promise<UploadedReceipt> {
  const { client, endpoint, publicBase } = spacesConfig(words);
  const key = `${prefix}/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.pdf`;
  let response: Response;
  try {
    response = await client.fetch(`${endpoint}/${key}`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': 'inline',
        'x-amz-acl': 'public-read',
        'cache-control': 'public, max-age=31536000, immutable',
      },
      body: new Uint8Array(buffer),
    });
  } catch {
    throw new ReceiptStorageError('upload_failed', `${words.Noun} upload failed.`);
  }
  if (!response.ok) {
    throw new ReceiptStorageError(
      'upload_failed',
      `${words.Noun} upload failed.`,
      response.status >= 400 && response.status < 500 ? response.status : 502,
    );
  }
  return { url: `${publicBase}/${key}`, key };
}

export async function uploadExpenseReceipt(
  payload: ExpenseReceiptPayload,
): Promise<UploadedReceipt> {
  return uploadSpacesImage(payload, 'receipts');
}

/** Best-effort delete of an object this app uploaded under `prefix/`. */
export async function deleteSpacesObject(key: string | null, prefix: string): Promise<void> {
  if (!key || !key.startsWith(`${prefix}/`)) return;
  try {
    const { client, endpoint } = spacesConfig();
    await client.fetch(`${endpoint}/${key}`, { method: 'DELETE' });
  } catch {
    // Storage cleanup is best effort after the database mutation is complete.
  }
}

export async function deleteExpenseReceipt(key: string | null): Promise<void> {
  await deleteSpacesObject(key, 'receipts');
}
