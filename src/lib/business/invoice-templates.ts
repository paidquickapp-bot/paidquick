// @polsia:user-owned — invoice/estimate template catalog shared by the editor, contracts and PDF renderer.

export const INVOICE_TEMPLATE_IDS = ['classic', 'modern', 'minimal', 'bold', 'contractor'] as const;
export type InvoiceTemplateId = (typeof INVOICE_TEMPLATE_IDS)[number];

/** The only template available to guests and Free accounts. */
export const FREE_INVOICE_TEMPLATE: InvoiceTemplateId = 'classic';

export interface InvoiceTemplateInfo {
  id: InvoiceTemplateId;
  name: string;
  description: string;
  /** Default accent used when neither the invoice nor the account branding sets one. */
  defaultAccent: string;
  proOnly: boolean;
}

export const INVOICE_TEMPLATES: readonly InvoiceTemplateInfo[] = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'Clean layout with a navy accent bar',
    defaultAccent: '#1F3A5F',
    proOnly: false,
  },
  {
    id: 'modern',
    name: 'Modern',
    description: 'Full-color header band',
    defaultAccent: '#0F766E',
    proOnly: true,
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Airy, elegant and understated',
    defaultAccent: '#1F2937',
    proOnly: true,
  },
  {
    id: 'bold',
    name: 'Bold',
    description: 'Color sidebar, high contrast',
    defaultAccent: '#D9532B',
    proOnly: true,
  },
  {
    id: 'contractor',
    name: 'Contractor',
    description: 'Dark header, sturdy job layout',
    defaultAccent: '#F59E0B',
    proOnly: true,
  },
];

/** Preset accent swatches offered to Pro users in the editor. */
export const INVOICE_ACCENT_SWATCHES: readonly { name: string; value: string }[] = [
  { name: 'Navy', value: '#1F3A5F' },
  { name: 'Teal', value: '#0F766E' },
  { name: 'Green', value: '#2F7D32' },
  { name: 'Orange', value: '#D9532B' },
  { name: 'Red', value: '#B91C1C' },
  { name: 'Purple', value: '#5B3E96' },
  { name: 'Charcoal', value: '#1F2937' },
  { name: 'Gold', value: '#B7862B' },
];

export function isInvoiceTemplate(value: unknown): value is InvoiceTemplateId {
  return (INVOICE_TEMPLATE_IDS as readonly unknown[]).includes(value);
}

export function invoiceTemplateInfo(id: InvoiceTemplateId): InvoiceTemplateInfo {
  return (
    INVOICE_TEMPLATES.find((template) => template.id === id) ??
    (INVOICE_TEMPLATES[0] as InvoiceTemplateInfo)
  );
}

export function defaultTemplateAccent(id: InvoiceTemplateId): string {
  return invoiceTemplateInfo(id).defaultAccent;
}

const HEX = /^#[0-9a-fA-F]{6}$/;

export function normalizeHexColor(value: unknown): string | null {
  return typeof value === 'string' && HEX.test(value.trim()) ? value.trim().toUpperCase() : null;
}

export function hexToRgb(hex: string): [number, number, number] {
  const value = normalizeHexColor(hex) ?? '#000000';
  return [
    Number.parseInt(value.slice(1, 3), 16) / 255,
    Number.parseInt(value.slice(3, 5), 16) / 255,
    Number.parseInt(value.slice(5, 7), 16) / 255,
  ];
}

export function rgbToHex([r, g, b]: [number, number, number]): string {
  const part = (value: number) =>
    Math.round(Math.min(1, Math.max(0, value)) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

function channel(value: number): number {
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of a hex color (0 = black, 1 = white). */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export const INK_HEX = '#111827';

/**
 * White or near-black text for a filled accent area. White is preferred while it
 * still has solid contrast (>= 3.6:1, used for bold labels and large amounts);
 * light fills such as amber or gold switch to near-black.
 */
export function readableTextOn(fillHex: string): string {
  const luminance = relativeLuminance(fillHex);
  const contrastWhite = 1.05 / (luminance + 0.05);
  const contrastInk = (luminance + 0.05) / (relativeLuminance(INK_HEX) + 0.05);
  return contrastWhite >= 3.6 || contrastWhite >= contrastInk ? '#FFFFFF' : INK_HEX;
}

/** Mix a color toward another (amount 0 = original, 1 = target). */
export function mixHex(hex: string, targetHex: string, amount: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(targetHex);
  return rgbToHex([
    a[0] + (b[0] - a[0]) * amount,
    a[1] + (b[1] - a[1]) * amount,
    a[2] + (b[2] - a[2]) * amount,
  ]);
}

/** Accent variant that stays readable as text on a white page. */
export function accentTextOnWhite(accentHex: string): string {
  let color = accentHex;
  for (let step = 0; step < 6 && 1.05 / (relativeLuminance(color) + 0.05) < 3.2; step++) {
    color = mixHex(color, '#000000', 0.18);
  }
  return color;
}
