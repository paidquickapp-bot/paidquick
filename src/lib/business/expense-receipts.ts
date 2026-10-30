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

function spacesConfig(): SpacesConfig {
  const key = process.env.SPACES_KEY?.trim();
  const secret = process.env.SPACES_SECRET?.trim();
  const bucket = process.env.SPACES_BUCKET?.trim();
  const region = process.env.SPACES_REGION?.trim() || 'nyc3';
  if (!key || !secret || !bucket) {
    throw new ReceiptStorageError(
      'storage_not_configured',
      'Receipt storage is not configured for this deployment.',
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

function validateReceiptPayload(payload: ExpenseReceiptPayload): Buffer {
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
      'Use a JPG, PNG, GIF, or WebP receipt image. HEIC and HEIF are not supported.',
      400,
    );
  }
  if (payload.data.length % 4 === 1 || !/^[A-Za-z0-9+/]*={0,2}$/.test(payload.data)) {
    throw new ReceiptStorageError('malformed_multipart', 'The receipt image data is invalid.', 400);
  }
  const buffer = Buffer.from(payload.data, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_RECEIPT_BYTES) {
    throw new ReceiptStorageError(
      'file_too_large',
      'Receipt images must be smaller than 8 MB.',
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

export async function uploadExpenseReceipt(
  payload: ExpenseReceiptPayload,
): Promise<UploadedReceipt> {
  const buffer = validateReceiptPayload(payload);
  const { client, endpoint, publicBase } = spacesConfig();
  const ext = EXTENSION_BY_MIME[payload.mimeType] ?? extension(payload.fileName);
  const key = `receipts/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;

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
    throw new ReceiptStorageError('upload_failed', 'Receipt upload failed.');
  }
  if (!response.ok) {
    throw new ReceiptStorageError(
      'upload_failed',
      'Receipt upload failed.',
      response.status >= 400 && response.status < 500 ? response.status : 502,
    );
  }
  return { url: `${publicBase}/${key}`, key };
}

export async function deleteExpenseReceipt(key: string | null): Promise<void> {
  if (!key || !key.startsWith('receipts/')) return;
  try {
    const { client, endpoint } = spacesConfig();
    await client.fetch(`${endpoint}/${key}`, { method: 'DELETE' });
  } catch {
    // Receipt cleanup is best effort after the database mutation is complete.
  }
}
