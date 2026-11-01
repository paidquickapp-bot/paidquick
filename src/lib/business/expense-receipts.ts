// @polsia:user-owned — server-only R2 receipt adapter for Pro expenses.
import 'server-only';

import { randomUUID } from 'node:crypto';
import { AwsClient } from 'aws4fetch';
import { canonicalUrl } from '@/lib/business/canonical-url';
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

/** Prefixes the app may serve back through /api/storage (unguessable uuid keys only). */
export const SERVABLE_STORAGE_PREFIXES = ['job-photos/', 'receipts/'] as const;

/** URL the app serves a private object from (see /api/storage/[...key]). */
export function storageProxyUrl(key: string): string {
  return canonicalUrl(`/api/storage/${key}`);
}

/**
 * PUTs one object. Tries a public-read object first; when the bucket or a bucket-limited access
 * key refuses the ACL, stores it private instead and returns an app URL that serves it.
 */
async function putSpacesObject(
  key: string,
  body: Buffer,
  headers: Record<string, string>,
  words: ImageNoun,
): Promise<UploadedReceipt> {
  const { client, endpoint, publicBase } = spacesConfig(words);
  // Sign with aws4fetch, then send the bytes with a plain fetch. aws4fetch's own fetch passes a
  // Request object, which Node streams with chunked encoding and no Content-Length; Spaces
  // waits for the length and answers RequestTimeout.
  const put = async (acl: boolean) => {
    const signed = await client.sign(`${endpoint}/${key}`, {
      method: 'PUT',
      headers: {
        ...headers,
        ...(acl ? { 'x-amz-acl': 'public-read' } : {}),
        'cache-control': 'public, max-age=31536000, immutable',
      },
      body: new Uint8Array(body),
    });
    return fetch(signed.url, {
      method: 'PUT',
      headers: signed.headers,
      body: new Uint8Array(body),
    });
  };

  let response: Response;
  try {
    response = await put(true);
    if (!response.ok && response.status >= 400 && response.status < 500) {
      const detail = await response.text().catch(() => '');
      console.warn(
        `Spaces public upload refused (${response.status}); retrying private.`,
        detail.slice(0, 300),
      );
      response = await put(false);
      if (response.ok) return { url: storageProxyUrl(key), key };
    }
  } catch (error) {
    console.error('Spaces upload request failed.', error);
    throw new ReceiptStorageError('upload_failed', `${words.Noun} upload failed.`);
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error(`Spaces upload failed (${response.status}).`, detail.slice(0, 300));
    const code = /<Code>([A-Za-z]+)<\/Code>/.exec(detail)?.[1];
    throw new ReceiptStorageError(
      'upload_failed',
      `${words.Noun} upload failed${code ? ` (${code})` : ''}.`,
      response.status >= 400 && response.status < 500 ? response.status : 502,
    );
  }
  return { url: `${publicBase}/${key}`, key };
}

/** Signed GET of a private object for the /api/storage proxy. Returns null when missing. */
export async function getSpacesObject(key: string): Promise<Response | null> {
  if (!SERVABLE_STORAGE_PREFIXES.some((prefix) => key.startsWith(prefix))) return null;
  if (!/^[a-z-]+\/\d{4}-\d{2}\/[0-9a-f-]{36}\.(?:jpg|jpeg|png|gif|webp|pdf)$/.test(key))
    return null;
  try {
    const { client, endpoint } = spacesConfig();
    const response = await client.fetch(`${endpoint}/${key}`, { method: 'GET' });
    return response.ok ? response : null;
  } catch {
    return null;
  }
}

/**
 * Uploads one validated image to Spaces under `<prefix>/<yyyy-mm>/<uuid>.<ext>`. Shared by
 * expense receipts and Pro invoice job photos.
 */
export async function uploadSpacesImage(
  payload: ExpenseReceiptPayload,
  prefix: string,
  words: ImageNoun = RECEIPT_NOUN,
): Promise<UploadedReceipt> {
  const buffer = validateReceiptPayload(payload, words);
  const ext = EXTENSION_BY_MIME[payload.mimeType] ?? extension(payload.fileName);
  const key = `${prefix}/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
  return putSpacesObject(key, buffer, { 'content-type': payload.mimeType }, words);
}

/**
 * Uploads an already-validated PDF to Spaces under `<prefix>/<yyyy-mm>/<uuid>.pdf` (shown
 * inline). Used for Pro job attachments such as permits and receipts.
 */
export async function uploadSpacesPdf(
  buffer: Buffer,
  prefix: string,
  words: ImageNoun = { noun: 'file', Noun: 'File' },
): Promise<UploadedReceipt> {
  const key = `${prefix}/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.pdf`;
  return putSpacesObject(
    key,
    buffer,
    { 'content-type': 'application/pdf', 'content-disposition': 'inline' },
    words,
  );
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
