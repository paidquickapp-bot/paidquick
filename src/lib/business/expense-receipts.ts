// @polsia:user-owned — server-only R2 receipt adapter for Pro expenses.
import 'server-only';

import FormData from 'form-data';
import fetch from 'node-fetch';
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

function getR2BaseUrl(): string {
  const origin = process.env.POLSIA_R2_BASE_URL || process.env.POLSIA_API_BASE_URL;
  if (!origin) {
    throw new ReceiptStorageError(
      'r2_not_configured',
      'Receipt storage is not configured for this deployment.',
      503,
    );
  }
  if (!process.env.POLSIA_API_KEY) {
    throw new ReceiptStorageError(
      'r2_not_configured',
      'Receipt storage credentials are not configured for this deployment.',
      503,
    );
  }
  return `${origin.replace(/\/+$/, '')}/api/proxy/r2`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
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

async function responseBody(response: fetch.Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function uploadExpenseReceipt(
  payload: ExpenseReceiptPayload,
): Promise<UploadedReceipt> {
  const buffer = validateReceiptPayload(payload);
  const formData = new FormData();
  const safeFileName = payload.fileName.replace(/[\\/]/g, '_');
  formData.append('file', buffer, { filename: safeFileName, contentType: payload.mimeType });

  const response = await fetch(`${getR2BaseUrl()}/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.POLSIA_API_KEY}`,
      ...formData.getHeaders(),
    },
    body: formData,
  });
  const body = await responseBody(response);
  const bodyRecord = isRecord(body) ? body : null;
  const errorRecord = bodyRecord && isRecord(bodyRecord.error) ? bodyRecord.error : null;
  if (!response.ok || bodyRecord?.success !== true) {
    throw new ReceiptStorageError(
      typeof errorRecord?.code === 'string' ? errorRecord.code : 'upload_failed',
      typeof errorRecord?.message === 'string' ? errorRecord.message : 'Receipt upload failed.',
      response.status >= 400 && response.status < 500 ? response.status : 502,
    );
  }
  const file = isRecord(bodyRecord.file) ? bodyRecord.file : null;
  if (typeof file?.url !== 'string' || typeof file.key !== 'string' || !file.url || !file.key) {
    throw new ReceiptStorageError(
      'malformed_multipart',
      'Receipt storage returned invalid file metadata.',
    );
  }
  return { url: file.url, key: file.key };
}

export async function deleteExpenseReceipt(key: string | null): Promise<void> {
  if (!key) return;
  try {
    await fetch(`${getR2BaseUrl()}/files/${encodeURIComponent(key)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${process.env.POLSIA_API_KEY}` },
    });
  } catch {
    // Receipt cleanup is best effort after the database mutation is complete.
  }
}
