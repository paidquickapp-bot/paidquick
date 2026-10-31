// @polsia:user-owned — structured invoice/estimate layout carried inside document specs.
//
// The framework-owned DocumentSpec (src/lib/pdf/schema.ts) only knows generic
// title/meta/table fields. Invoices and estimates additionally carry an
// optional `layout` block with the structured data the designed PDF templates
// need. Older stored snapshots without it still parse and render with the
// generic renderer. Client-safe: no server-only imports.

import { z } from 'zod';
import {
  INVOICE_TEMPLATE_IDS,
  type InvoiceTemplateId,
  normalizeHexColor,
} from '@/lib/business/invoice-templates';
import { invoiceLogoDataUrlSchema } from '@/lib/contracts/invoice-branding';
import { type DocumentSpec, documentSpecSchema } from '@/lib/pdf/schema';

export const layoutCurrencySchema = z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD']);
export type LayoutCurrency = z.infer<typeof layoutCurrencySchema>;

const partySchema = z.object({
  name: z.string(),
  contact: z.string(),
  address: z.string(),
});

export const layoutLineItemSchema = z.object({
  description: z.string(),
  quantity: z.number().nonnegative(),
  unitAmountCents: z.number().int(),
  amountCents: z.number().int(),
});

export const layoutPaymentInstructionSchema = z.object({
  label: z.string().min(1),
  value: z.string(),
  detail: z.string().optional(),
});

export const layoutAdjustmentSchema = z.object({
  label: z.string().min(1),
  amountCents: z.number().int(),
});

export const invoiceLayoutSchema = z.object({
  version: z.literal(1),
  kind: z.enum(['invoice', 'estimate']),
  template: z.enum(INVOICE_TEMPLATE_IDS),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  logoDataUrl: invoiceLogoDataUrlSchema.optional(),
  language: z.enum(['en', 'es']),
  business: partySchema,
  client: partySchema,
  number: z.string(),
  issueDate: z.string(),
  dueDate: z.string(),
  paymentTerms: z.string(),
  currency: layoutCurrencySchema,
  lineItems: z.array(layoutLineItemSchema),
  subtotalCents: z.number().int(),
  discountCents: z.number().int().nonnegative(),
  taxRatePercent: z.number().nonnegative(),
  taxCents: z.number().int(),
  adjustments: z.array(layoutAdjustmentSchema),
  totalCents: z.number().int(),
  amountPaidCents: z.number().int().nonnegative(),
  depositCents: z.number().int().nonnegative().optional(),
  balanceDueCents: z.number().int(),
  paymentInstructions: z.array(layoutPaymentInstructionSchema),
  notes: z.string(),
});

export type InvoiceLayout = z.infer<typeof invoiceLayoutSchema>;
export type LayoutPaymentInstruction = z.infer<typeof layoutPaymentInstructionSchema>;

/** DocumentSpec plus the optional structured invoice layout block. */
export const invoiceDocumentSpecSchema = documentSpecSchema.extend({
  layout: invoiceLayoutSchema.optional(),
});
export type InvoiceLayoutDocumentSpec = DocumentSpec & { layout?: InvoiceLayout };

/** Reads a valid layout block from any stored or posted document; invalid blocks are ignored. */
export function readInvoiceLayout(value: unknown): InvoiceLayout | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const parsed = invoiceLayoutSchema.safeParse((value as { layout?: unknown }).layout);
  return parsed.success ? parsed.data : null;
}

/** Returns the document with only a valid layout block attached (or none). */
export function withParsedLayout<T extends DocumentSpec>(
  document: T,
  raw: unknown,
): T & { layout?: InvoiceLayout } {
  const layout = readInvoiceLayout(raw);
  const { layout: _ignored, ...rest } = document as T & { layout?: unknown };
  return (layout ? { ...rest, layout } : rest) as T & { layout?: InvoiceLayout };
}

/**
 * Free (guest and Free-account) documents: Classic template, default accent, no logo.
 * The attribution footer itself is applied separately by applyInvoiceAttribution.
 */
export function restrictFreeInvoiceLayout<T extends DocumentSpec & { layout?: unknown }>(
  document: T,
): T {
  const layout = readInvoiceLayout(document);
  const {
    layout: _layout,
    logoDataUrl: _logo,
    invoiceAccentColor: _accent,
    hidePaidQuickFooter: _hide,
    ...rest
  } = document as T & {
    logoDataUrl?: unknown;
    invoiceAccentColor?: unknown;
    hidePaidQuickFooter?: unknown;
  };
  if (!layout) return rest as unknown as T;
  const { logoDataUrl: _layoutLogo, accentColor: _layoutAccent, ...freeLayout } = layout;
  return { ...rest, layout: { ...freeLayout, template: 'classic' } } as unknown as T;
}

export function layoutTemplate(layout: InvoiceLayout): InvoiceTemplateId {
  return layout.template;
}

export function layoutAccent(layout: InvoiceLayout, fallback: string): string {
  return normalizeHexColor(layout.accentColor) ?? fallback;
}

// ---------------------------------------------------------------------------
// Payment instructions embedded in free-text notes
// ---------------------------------------------------------------------------

/**
 * The editor inserts payment instructions into the notes as
 * "Payment method: X / Send payment directly to: Y / Include invoice N in the payment note."
 * blocks. Split them out so templates can show a dedicated "How to pay" panel.
 */
export function splitPaymentInstructions(notes: string): {
  notes: string;
  instructions: LayoutPaymentInstruction[];
} {
  const instructions: LayoutPaymentInstruction[] = [];
  const rest: string[] = [];
  let current: LayoutPaymentInstruction | null = null;
  for (const rawLine of notes.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trim();
    const method = /^Payment method:\s*(.+)$/i.exec(line);
    if (method?.[1]) {
      current = { label: method[1].trim(), value: '' };
      instructions.push(current);
      continue;
    }
    if (current) {
      const destination = /^Send payment directly to:\s*(.+)$/i.exec(line);
      if (destination?.[1] && !current.value) {
        current.value = destination[1].trim();
        continue;
      }
      if (/^Include invoice .+ in the payment note\.?$/i.test(line) && !current.detail) {
        current.detail = line;
        continue;
      }
      current = null;
    }
    // Quick typed lines such as "Venmo @name", "Cash App: $name" or "Zelle - 904-555-0142".
    const quick =
      /^(Venmo|Cash\s?App|Zelle|PayPal(?:\.Me)?|Apple\s?Cash|Square)\b\s*[:\-–]?\s*(\S.*)$/i.exec(
        line,
      );
    if (quick?.[1] && quick[2] && !/^(?:or|and)\b/i.test(quick[2])) {
      instructions.push({ label: quick[1].replace(/\s+/g, ' ').trim(), value: quick[2].trim() });
      continue;
    }
    rest.push(rawLine);
  }
  return {
    notes: rest
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
    instructions,
  };
}

/** Merge account-level payment methods (hosted invoices) with ones typed into the notes. */
export function mergePaymentInstructions(
  primary: LayoutPaymentInstruction[],
  secondary: LayoutPaymentInstruction[],
): LayoutPaymentInstruction[] {
  const key = (label: string) =>
    label
      .toLowerCase()
      .replace(/[^a-z]/g, '')
      .replace(/me$/, '');
  const seen = new Set(primary.map((item) => key(item.label)));
  return [...primary, ...secondary.filter((item) => !seen.has(key(item.label)))];
}

/** Update the money fields after late fees / recorded payments are projected. */
export function withLayoutFinancials<T extends DocumentSpec & { layout?: InvoiceLayout }>(
  document: T,
  input: {
    totalCents: number;
    lateFee?: { label: string; amountCents: number } | null;
    amountPaidCents?: number;
    balanceDueCents?: number;
    paymentMethods?: LayoutPaymentInstruction[];
  },
): T {
  const layout = readInvoiceLayout(document);
  if (!layout) return document;
  const adjustments = layout.adjustments.filter((item) => !item.label.startsWith('Late fee'));
  if (input.lateFee && input.lateFee.amountCents > 0) adjustments.push(input.lateFee);
  const amountPaidCents = Math.max(0, input.amountPaidCents ?? layout.amountPaidCents);
  return {
    ...document,
    layout: {
      ...layout,
      adjustments,
      totalCents: input.totalCents,
      amountPaidCents,
      balanceDueCents: input.balanceDueCents ?? Math.max(0, input.totalCents - amountPaidCents),
      paymentInstructions: input.paymentMethods
        ? mergePaymentInstructions(input.paymentMethods, layout.paymentInstructions)
        : layout.paymentInstructions,
    },
  };
}

// ---------------------------------------------------------------------------
// Formatting + copy used by both the PDF renderer and the on-screen preview
// ---------------------------------------------------------------------------

export function formatLayoutMoney(cents: number, currency: LayoutCurrency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

const MONTHS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const MONTHS_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sept',
  'oct',
  'nov',
  'dic',
];

/** "Oct 30, 2026" (en) or "30 oct 2026" (es). Non-ISO values are returned unchanged. */
export function formatLayoutDate(value: string, language: 'en' | 'es' = 'en'): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return value;
  const [, year, month, day] = match;
  const monthIndex = Number(month) - 1;
  if (monthIndex < 0 || monthIndex > 11) return value;
  const dayNumber = Number(day);
  return language === 'es'
    ? `${dayNumber} ${MONTHS_ES[monthIndex]} ${year}`
    : `${MONTHS_EN[monthIndex]} ${dayNumber}, ${year}`;
}

export function formatLayoutQuantity(quantity: number): string {
  return Number.isInteger(quantity)
    ? String(quantity)
    : quantity.toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
}

export interface InvoiceLayoutCopy {
  title: string;
  number: string;
  issueDate: string;
  dueDate: string;
  validUntil: string;
  terms: string;
  from: string;
  billTo: string;
  preparedFor: string;
  description: string;
  qty: string;
  rate: string;
  amount: string;
  subtotal: string;
  discount: string;
  tax: string;
  total: string;
  amountPaid: string;
  depositRequested: string;
  balanceDue: string;
  estimateTotal: string;
  dueBy: string;
  howToPay: string;
  notes: string;
  jobProject: string;
  page: (page: number, total: number) => string;
  continued: string;
}

export function invoiceLayoutCopy(
  kind: 'invoice' | 'estimate',
  language: 'en' | 'es',
): InvoiceLayoutCopy {
  const es = language === 'es';
  const estimate = kind === 'estimate';
  return {
    title: es ? (estimate ? 'COTIZACIÓN' : 'FACTURA') : estimate ? 'ESTIMATE' : 'INVOICE',
    number: es
      ? estimate
        ? 'Cotización n.º'
        : 'Factura n.º'
      : estimate
        ? 'Estimate #'
        : 'Invoice #',
    issueDate: es ? 'Fecha de emisión' : 'Issue date',
    dueDate: es ? 'Vencimiento' : 'Due date',
    validUntil: es ? 'Válida hasta' : 'Valid until',
    terms: es ? 'Condiciones' : 'Terms',
    from: es ? 'De' : 'From',
    billTo: es ? 'Facturar a' : 'Bill to',
    preparedFor: es ? 'Preparada para' : 'Prepared for',
    description: es ? 'Descripción' : 'Description',
    qty: es ? 'Cant.' : 'Qty',
    rate: es ? 'Precio' : 'Rate',
    amount: es ? 'Importe' : 'Amount',
    subtotal: 'Subtotal',
    discount: es ? 'Descuento' : 'Discount',
    tax: es ? 'Impuesto' : 'Tax',
    total: 'Total',
    amountPaid: es ? 'Pagado' : 'Amount paid',
    depositRequested: es ? 'Depósito solicitado' : 'Deposit requested',
    balanceDue: es ? 'Saldo pendiente' : 'Balance due',
    estimateTotal: es ? 'Total estimado' : 'Estimate total',
    dueBy: es ? 'Vence el' : 'Due',
    howToPay: es ? 'Cómo pagar' : 'How to pay',
    notes: es ? 'Notas' : 'Notes',
    jobProject: es ? 'Trabajo / Proyecto' : 'Job / Project',
    page: (page, total) => (es ? `Página ${page} de ${total}` : `Page ${page} of ${total}`),
    continued: es ? 'continuación' : 'continued',
  };
}

/** Localized adjustment labels produced by the system (e.g. late fees). */
export function localizeAdjustmentLabel(label: string, language: 'en' | 'es'): string {
  if (language !== 'es') return label;
  const lateFee = /^Late fee \((\d+(?:\.\d+)?)%, (\d+) days overdue\)$/.exec(label);
  if (lateFee) return `Recargo por mora (${lateFee[1]}%, ${lateFee[2]} días de atraso)`;
  return label;
}

export function formatTaxRate(rate: number): string {
  return `${Number.isInteger(rate) ? rate : Number(rate.toFixed(2))}%`;
}
