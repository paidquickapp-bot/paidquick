// @polsia:user-owned — shared contract for private invoice branding settings.

import { z } from 'zod';

export const invoiceAccentColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Use a six-digit hex color such as #1A1A1F.')
  .transform((value) => value.toUpperCase());

const MAX_LOGO_BYTES = 512 * 1024;

function isBoundedLogoDataUrl(value: string): boolean {
  const match = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match?.[2]) return false;
  const encoded = match[2].replace(/=+$/, '');
  const byteLength = Math.floor((encoded.length * 3) / 4);
  return byteLength > 0 && byteLength <= MAX_LOGO_BYTES;
}

export const invoiceLogoDataUrlSchema = z
  .string()
  .refine(isBoundedLogoDataUrl, 'Choose a PNG or JPEG logo smaller than 512 KiB.');

export const invoiceBrandingResponseSchema = z.object({
  invoiceAccentColor: invoiceAccentColorSchema.nullable(),
  logoDataUrl: invoiceLogoDataUrlSchema.nullable(),
  hidePaidQuickFooter: z.boolean(),
});

export const invoiceBrandingUpdateSchema = z
  .object({
    invoiceAccentColor: invoiceAccentColorSchema.nullable(),
    logoDataUrl: invoiceLogoDataUrlSchema.nullable(),
    hidePaidQuickFooter: z.boolean(),
  })
  .strict();

export type InvoiceBrandingResponse = z.infer<typeof invoiceBrandingResponseSchema>;
export type InvoiceBrandingUpdate = z.infer<typeof invoiceBrandingUpdateSchema>;
