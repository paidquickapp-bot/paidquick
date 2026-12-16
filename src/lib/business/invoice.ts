// @polsia:user-owned — PaidQuick invoice calculations and PDF payload mapping.

import { applyInvoiceAttribution } from '@/lib/business/invoice-attribution';
import { invoicePaymentTermsLabel, paymentTermsDaysBetween } from '@/lib/business/invoice-defaults';
import {
  type InvoiceTemplateId,
  isInvoiceTemplate as isKnownInvoiceTemplate,
  normalizeHexColor,
} from '@/lib/business/invoice-templates';
import {
  buildCashAppPaymentInstruction,
  resolveInvoicePaymentText,
} from '@/lib/business/payment-links';
import {
  invoiceAccentColorSchema,
  invoiceLogoDataUrlSchema,
} from '@/lib/contracts/invoice-branding';
import { type InvoiceLayout, splitPaymentInstructions } from '@/lib/pdf/invoice-layout';
import type { DocumentSpec } from '@/lib/pdf/schema';

export type InvoiceTemplate = InvoiceTemplateId;
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';

export const SUPPORTED_CURRENCIES: readonly CurrencyCode[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'];
export const DEFAULT_CURRENCY: CurrencyCode = 'USD';
export const MAX_LOGO_BYTES = 512 * 1024;
export const INVOICE_DRAFT_STORAGE_KEY = 'paidquick.invoice-draft.v1';
export const INVOICE_DRAFT_STORAGE_VERSION = 1 as const;

export type PaymentInstructionMethod = 'venmo' | 'cash-app' | 'zelle' | 'paypal';

export const PAYMENT_INSTRUCTION_TEMPLATES: Readonly<Record<PaymentInstructionMethod, string>> = {
  venmo:
    'Payment method: Venmo\nSend payment directly to: @your-venmo-username\nInclude invoice [number] in the payment note.',
  'cash-app':
    'Payment method: Cash App\nSend payment directly to: $your-cashtag\nInclude invoice [number] in the payment note.',
  zelle:
    'Payment method: Zelle\nSend payment directly to: your-email@example.com or phone number\nInclude invoice [number] in the payment note.',
  paypal:
    'Payment method: PayPal\nSend payment directly to: paypal.me/your-name or your PayPal email\nInclude invoice [number] in the payment note.',
};

export function effectiveInvoiceBusinessName(
  businessName: string | null | undefined,
  accountName: string | null | undefined,
): string {
  return businessName?.trim() || accountName?.trim() || 'PaidQuick sender';
}

export function resolvePaymentInstruction(
  method: PaymentInstructionMethod,
  invoiceNumber: string,
  cashAppValue?: string | null,
): string | null {
  if (method === 'cash-app') {
    return (
      buildCashAppPaymentInstruction(cashAppValue, invoiceNumber) ??
      resolveInvoicePaymentText(PAYMENT_INSTRUCTION_TEMPLATES[method], invoiceNumber, cashAppValue)
    );
  }
  return resolveInvoicePaymentText(
    PAYMENT_INSTRUCTION_TEMPLATES[method],
    invoiceNumber,
    cashAppValue,
  );
}

export function storedInvoiceBusinessName(input: {
  storedSenderName: string;
  sourceDraft?: unknown;
  documentSpec?: unknown;
}): string {
  const source = isRecord(input.sourceDraft) ? input.sourceDraft : null;
  const sourceInvoiceDraft = source && isRecord(source.draft) ? source.draft : null;
  const sourceName =
    sourceInvoiceDraft && typeof sourceInvoiceDraft.businessName === 'string'
      ? sourceInvoiceDraft.businessName
      : '';
  if (sourceName.trim()) return sourceName.trim();
  const document = isRecord(input.documentSpec) ? input.documentSpec : null;
  const meta = document && Array.isArray(document.meta) ? document.meta : [];
  const from = meta.find(
    (entry): entry is Record<string, unknown> =>
      isRecord(entry) && entry.label === 'From' && typeof entry.value === 'string',
  );
  if (from && typeof from.value === 'string') {
    const name = from.value.split(' | ')[0]?.trim();
    if (name) return name;
  }
  return effectiveInvoiceBusinessName('', input.storedSenderName);
}

export interface InvoiceLineDraft {
  id: string;
  description: string;
  quantity: string;
  rate: string;
}

export interface InvoiceDraft {
  businessName: string;
  businessContact: string;
  businessAddress: string;
  clientName: string;
  clientContact: string;
  clientAddress: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  taxRate: string;
  notes: string;
  lineItems: InvoiceLineDraft[];
}

export interface InvoiceEditorOptions {
  currency: CurrencyCode;
  discount: string;
  logoDataUrl: string | null;
  /** Per-invoice accent (Pro). Falls back to account branding, then the template default. */
  accentColor?: string | null;
}

export interface InvoiceBrandingPreference {
  invoiceAccentColor: string | null;
  logoDataUrl: string | null;
  hidePaidQuickFooter: boolean;
}

export const DEFAULT_INVOICE_BRANDING: InvoiceBrandingPreference = {
  invoiceAccentColor: null,
  logoDataUrl: null,
  hidePaidQuickFooter: false,
};

type InvoiceBrandingInput = InvoiceBrandingPreference | string | null | undefined;

export type InvoiceDocumentSpec = DocumentSpec & {
  /** Currency is consumed by the invoice UI and retained in hosted snapshots. */
  currency?: CurrencyCode;
  /** A bounded PNG/JPEG data URL retained in hosted snapshots. */
  logoDataUrl?: string;
  /** Optional branded fields consumed by the invoice UI and future PDF renderer. */
  invoiceAccentColor?: string;
  hidePaidQuickFooter?: boolean;
  /** Structured data for the designed invoice/estimate PDF templates. */
  layout?: InvoiceLayout;
};

export interface InvoiceTotals {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  lineAmountsCents: number[];
  discountCents?: number;
  taxableSubtotalCents?: number;
}

export interface InvoiceValidationErrors {
  [field: string]: string;
}

export interface InvoiceDraftStoragePayload {
  version: typeof INVOICE_DRAFT_STORAGE_VERSION;
  draft: InvoiceDraft;
  template: InvoiceTemplate;
  options: InvoiceEditorOptions;
  /** Invoice language the visitor picked, so a restored draft never mixes languages. */
  language?: 'en' | 'es';
}

interface InvoiceDraftStorageShape {
  businessName: string;
  businessContact?: string;
  businessAddress?: string;
  clientName: string;
  clientContact?: string;
  clientAddress?: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate?: string;
  taxRate?: string;
  notes: string;
  lineItems: InvoiceLineDraft[];
  options?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isInvoiceTemplate(value: unknown): value is InvoiceTemplate {
  return isKnownInvoiceTemplate(value);
}

function isCurrencyCode(value: unknown): value is CurrencyCode {
  return SUPPORTED_CURRENCIES.includes(value as CurrencyCode);
}

function isInvoiceDraftShape(value: unknown): value is InvoiceDraftStorageShape {
  if (!isRecord(value)) return false;
  const requiredFields = [
    'businessName',
    'clientName',
    'invoiceNumber',
    'issueDate',
    'notes',
  ] as const;
  if (requiredFields.some((field) => typeof value[field] !== 'string')) return false;
  const optionalDetailFields = [
    'businessContact',
    'businessAddress',
    'clientContact',
    'clientAddress',
  ] as const;
  if (
    optionalDetailFields.some(
      (field) => value[field] !== undefined && typeof value[field] !== 'string',
    )
  ) {
    return false;
  }
  if (
    (value.dueDate !== undefined && typeof value.dueDate !== 'string') ||
    (value.taxRate !== undefined && typeof value.taxRate !== 'string')
  ) {
    return false;
  }
  if (!Array.isArray(value.lineItems)) return false;
  return value.lineItems.every((item) => {
    if (!isRecord(item) || typeof item.id !== 'string' || item.id.trim() === '') return false;
    return (
      typeof item.description === 'string' &&
      typeof item.quantity === 'string' &&
      typeof item.rate === 'string'
    );
  });
}

function defaultDueDate(issueDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) return '';
  const date = new Date(`${issueDate}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== issueDate) return '';
  date.setUTCDate(date.getUTCDate() + 14);
  return date.toISOString().slice(0, 10);
}

export const DEFAULT_INVOICE_EDITOR_OPTIONS: InvoiceEditorOptions = {
  currency: DEFAULT_CURRENCY,
  discount: '',
  logoDataUrl: null,
};

export function normalizeInvoiceOptions(value: unknown): InvoiceEditorOptions {
  if (!isRecord(value)) return { ...DEFAULT_INVOICE_EDITOR_OPTIONS };
  const accentColor = normalizeHexColor(value.accentColor);
  return {
    currency: isCurrencyCode(value.currency) ? value.currency : DEFAULT_CURRENCY,
    discount: typeof value.discount === 'string' ? value.discount : '',
    logoDataUrl: isValidLogoDataUrl(value.logoDataUrl) ? value.logoDataUrl : null,
    ...(accentColor ? { accentColor } : {}),
  };
}

export function serializeInvoiceDraft(
  draft: InvoiceDraft,
  template: InvoiceTemplate,
  options: InvoiceEditorOptions = DEFAULT_INVOICE_EDITOR_OPTIONS,
  language?: 'en' | 'es',
): string {
  return JSON.stringify({
    version: INVOICE_DRAFT_STORAGE_VERSION,
    draft,
    template,
    options: normalizeInvoiceOptions(options),
    ...(language ? { language } : {}),
  } satisfies InvoiceDraftStoragePayload);
}

export function parseInvoiceDraft(value: string): InvoiceDraftStoragePayload | null {
  try {
    const parsed: unknown = JSON.parse(value);
    if (
      !isRecord(parsed) ||
      parsed.version !== INVOICE_DRAFT_STORAGE_VERSION ||
      !isInvoiceTemplate(parsed.template) ||
      !isInvoiceDraftShape(parsed.draft)
    ) {
      return null;
    }
    return {
      version: INVOICE_DRAFT_STORAGE_VERSION,
      draft: {
        ...parsed.draft,
        businessContact: parsed.draft.businessContact ?? '',
        businessAddress: parsed.draft.businessAddress ?? '',
        clientContact: parsed.draft.clientContact ?? '',
        clientAddress: parsed.draft.clientAddress ?? '',
        dueDate: parsed.draft.dueDate ?? defaultDueDate(parsed.draft.issueDate),
        taxRate: parsed.draft.taxRate ?? '0',
      },
      template: parsed.template,
      options: normalizeInvoiceOptions(parsed.options),
      ...(parsed.language === 'en' || parsed.language === 'es'
        ? { language: parsed.language }
        : {}),
    };
  } catch {
    return null;
  }
}

/**
 * The guest editor keeps one saved draft for both modes, so a draft saved while making an estimate
 * still carries its EST- number. When that draft comes back as an invoice, give it a fresh invoice
 * number so the PDF never says INVOICE / FACTURA next to an estimate number.
 */
export function invoiceNumberForRestoredDraft(
  invoiceNumber: string,
  freshInvoiceNumber: string,
): string {
  return /^EST-/i.test(invoiceNumber.trim()) ? freshInvoiceNumber : invoiceNumber;
}

/**
 * A guest draft restored on a later day keeps its typed details, but its dates move to today
 * (same payment terms) and an untouched automatic number (INV-<old issue date>) gets today's
 * number, so a returning visitor doesn't send a back-dated invoice with a repeated number.
 * Dates in the future (the user picked them) and numbers the user typed are kept.
 */
export function refreshRestoredDraftDates(
  draft: InvoiceDraft,
  fresh: { issueDate: string; invoiceNumber: string },
): InvoiceDraft {
  const today = fresh.issueDate;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.issueDate) || draft.issueDate >= today) return draft;
  const terms = paymentTermsDaysBetween(draft.issueDate, draft.dueDate) ?? 14;
  const due = new Date(`${today}T00:00:00.000Z`);
  due.setUTCDate(due.getUTCDate() + terms);
  const autoNumber = `INV-${draft.issueDate.replaceAll('-', '')}`;
  return {
    ...draft,
    issueDate: today,
    dueDate: due.toISOString().slice(0, 10),
    invoiceNumber:
      draft.invoiceNumber.trim() === autoNumber ? fresh.invoiceNumber : draft.invoiceNumber,
  };
}

export function hasMeaningfulInvoiceDraft(
  draft: InvoiceDraft,
  template: InvoiceTemplate,
  initialDraft: InvoiceDraft,
): boolean {
  if (template !== 'classic') return true;
  if (draft.businessName !== initialDraft.businessName) return true;
  if (draft.businessContact !== initialDraft.businessContact) return true;
  if (draft.businessAddress !== initialDraft.businessAddress) return true;
  if (draft.clientName !== initialDraft.clientName) return true;
  if (draft.clientContact !== initialDraft.clientContact) return true;
  if (draft.clientAddress !== initialDraft.clientAddress) return true;
  if (draft.invoiceNumber !== initialDraft.invoiceNumber) return true;
  if (draft.issueDate !== initialDraft.issueDate) return true;
  if (draft.dueDate !== initialDraft.dueDate) return true;
  if (draft.taxRate !== initialDraft.taxRate) return true;
  if (draft.notes !== initialDraft.notes) return true;
  if (draft.lineItems.length !== initialDraft.lineItems.length) return true;
  return draft.lineItems.some((item, index) => {
    const initialItem = initialDraft.lineItems[index];
    return (
      !initialItem ||
      item.id !== initialItem.id ||
      item.description !== initialItem.description ||
      item.quantity !== initialItem.quantity ||
      item.rate !== initialItem.rate
    );
  });
}

export function hasMeaningfulInvoiceOptions(
  options: InvoiceEditorOptions,
  initialOptions: InvoiceEditorOptions = DEFAULT_INVOICE_EDITOR_OPTIONS,
): boolean {
  return (
    options.currency !== initialOptions.currency ||
    options.discount !== initialOptions.discount ||
    options.logoDataUrl !== initialOptions.logoDataUrl ||
    (options.accentColor ?? null) !== (initialOptions.accentColor ?? null)
  );
}

export function parseMoneyToCents(value: string): number | null {
  const normalized = value.trim().replace(/^\$/, '').replace(/,/g, '');
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(normalized)) return null;
  const [dollars = '0', cents = ''] = normalized.split('.');
  const amount = Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : null;
}

export function parseQuantity(value: string): number | null {
  const normalized = value.trim();
  if (!/^\d+(?:\.\d{1,4})?$/.test(normalized)) return null;
  const quantity = Number(normalized);
  return Number.isFinite(quantity) ? quantity : null;
}

export function parsePercent(value: string): number | null {
  const normalized = value.trim();
  if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(normalized)) return null;
  const percent = Number(normalized);
  return percent >= 0 && percent <= 100 ? percent : null;
}

export function isValidLogoDataUrl(value: unknown): value is string {
  return typeof value === 'string' && invoiceLogoDataUrlSchema.safeParse(value).success;
}

function normalizeInvoiceBranding(input: InvoiceBrandingInput): InvoiceBrandingPreference {
  if (typeof input === 'string') {
    const accent = invoiceAccentColorSchema.safeParse(input);
    return {
      ...DEFAULT_INVOICE_BRANDING,
      invoiceAccentColor: accent.success ? accent.data : null,
    };
  }
  if (!input) return { ...DEFAULT_INVOICE_BRANDING };
  return {
    invoiceAccentColor: invoiceAccentColorSchema.safeParse(input.invoiceAccentColor).success
      ? invoiceAccentColorSchema.parse(input.invoiceAccentColor)
      : null,
    logoDataUrl: isValidLogoDataUrl(input.logoDataUrl) ? input.logoDataUrl : null,
    hidePaidQuickFooter: input.hidePaidQuickFooter === true,
  };
}

export function calculateInvoiceTotals(
  draft: Pick<InvoiceDraft, 'lineItems' | 'taxRate'>,
  options?: Pick<InvoiceEditorOptions, 'discount'>,
): InvoiceTotals {
  const lineAmountsCents = draft.lineItems.map((item) => {
    const quantity = parseQuantity(item.quantity) ?? 0;
    const rateCents = parseMoneyToCents(item.rate) ?? 0;
    return Math.round(quantity * rateCents);
  });
  const subtotalCents = lineAmountsCents.reduce((sum, amount) => sum + amount, 0);
  const discountCents = Math.min(parseMoneyToCents(options?.discount ?? '') ?? 0, subtotalCents);
  const taxableSubtotalCents = subtotalCents - discountCents;
  const taxRate = parsePercent(draft.taxRate) ?? 0;
  const taxCents = Math.round((taxableSubtotalCents * taxRate) / 100);
  const base = {
    subtotalCents,
    taxCents,
    totalCents: taxableSubtotalCents + taxCents,
    lineAmountsCents,
  };
  return options ? { ...base, discountCents, taxableSubtotalCents } : base;
}

function nonEmpty(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed || undefined;
}

export function validateInvoice(
  draft: InvoiceDraft,
  options: InvoiceEditorOptions = DEFAULT_INVOICE_EDITOR_OPTIONS,
): InvoiceValidationErrors {
  const errors: InvoiceValidationErrors = {};
  if (!nonEmpty(draft.clientName)) errors.clientName = 'Enter your client name.';
  if (!nonEmpty(draft.invoiceNumber)) errors.invoiceNumber = 'Enter an invoice number.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.issueDate)) errors.issueDate = 'Choose an issue date.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.dueDate)) errors.dueDate = 'Choose a due date.';
  const taxRate = parsePercent(draft.taxRate);
  if (taxRate === null) errors.taxRate = 'Use a percentage from 0 to 100.';
  if (!isCurrencyCode(options.currency)) errors.currency = 'Choose a supported currency.';
  if (!isValidLogoDataUrl(options.logoDataUrl) && options.logoDataUrl !== null) {
    errors.logo = 'Choose a PNG or JPEG logo smaller than 512 KiB.';
  }
  if (draft.issueDate && draft.dueDate && draft.dueDate < draft.issueDate) {
    errors.dueDate = 'Due date cannot be before the issue date.';
  }
  if (draft.lineItems.length === 0) errors.lineItems = 'Add at least one line item.';
  draft.lineItems.forEach((item, index) => {
    if (!nonEmpty(item.description))
      errors[`lineItems.${index}.description`] = 'Add a description.';
    const quantity = parseQuantity(item.quantity);
    if (quantity === null || quantity <= 0)
      errors[`lineItems.${index}.quantity`] = 'Use a quantity above 0.';
    if (parseMoneyToCents(item.rate) === null)
      errors[`lineItems.${index}.rate`] = `Use a ${options.currency} amount.`;
  });
  const subtotalCents = calculateInvoiceTotals(draft).subtotalCents;
  if (options.discount.trim() !== '') {
    const discountCents = parseMoneyToCents(options.discount);
    if (discountCents === null) {
      errors.discount = `Use a non-negative ${options.currency} amount with up to two decimals.`;
    } else if (discountCents > subtotalCents) {
      errors.discount = 'Discount cannot be greater than the line-item subtotal.';
    }
  }
  return errors;
}

function displayAddress(name: string, contact: string, address: string): string {
  return [name.trim(), contact.trim(), address.trim()].filter(Boolean).join(' | ');
}

export function formatInvoiceMoney(
  cents: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100);
}

function formatTax(rate: string, cents: number, currency: CurrencyCode): string {
  const parsed = parsePercent(rate) ?? 0;
  return `${parsed}% (${formatInvoiceMoney(cents, currency)})`;
}

export function buildInvoiceDocument(
  draft: InvoiceDraft,
  template: InvoiceTemplate,
  branding?: InvoiceBrandingInput,
  options: InvoiceEditorOptions = DEFAULT_INVOICE_EDITOR_OPTIONS,
  context: { paymentTermsDays?: number; fallbackBusinessName?: string } = {},
): {
  documentSpec: InvoiceDocumentSpec;
  fileName: string;
  totals: InvoiceTotals;
  accentColor: string | null;
} {
  const normalizedBranding = normalizeInvoiceBranding(branding);
  const normalizedOptions = normalizeInvoiceOptions(options);
  const totals = calculateInvoiceTotals(draft, normalizedOptions);
  const discountCents = totals.discountCents ?? 0;
  const taxableSubtotalCents = totals.taxableSubtotalCents ?? totals.subtotalCents;
  const sender = displayAddress(
    effectiveInvoiceBusinessName(draft.businessName, context.fallbackBusinessName),
    draft.businessContact,
    draft.businessAddress,
  );
  const recipient = displayAddress(draft.clientName, draft.clientContact, draft.clientAddress);
  const lineItems = draft.lineItems.map((item) => ({
    description: item.description || 'Line item',
    quantity: parseQuantity(item.quantity) ?? 0,
    unitAmountCents: parseMoneyToCents(item.rate) ?? 0,
  }));
  if (discountCents > 0) {
    lineItems.push({ description: 'Discount', quantity: 1, unitAmountCents: -discountCents });
  }
  const taxSummary = [
    `Subtotal: ${formatInvoiceMoney(totals.subtotalCents, normalizedOptions.currency)}`,
    discountCents > 0
      ? `Discount: -${formatInvoiceMoney(discountCents, normalizedOptions.currency)}`
      : null,
    `Taxable subtotal: ${formatInvoiceMoney(taxableSubtotalCents, normalizedOptions.currency)}`,
    `Tax: ${formatTax(draft.taxRate, totals.taxCents, normalizedOptions.currency)}`,
  ]
    .filter(Boolean)
    .join('\n');
  const paymentTermsLabel = invoicePaymentTermsLabel(
    context.paymentTermsDays ?? paymentTermsDaysBetween(draft.issueDate, draft.dueDate) ?? 14,
  );
  const commonMeta = [
    { label: 'Invoice number', value: draft.invoiceNumber.trim() || 'Draft' },
    { label: 'Issue date', value: draft.issueDate || 'Not set' },
    { label: 'Payment terms', value: paymentTermsLabel },
    { label: 'Due date', value: draft.dueDate || 'Not set' },
  ];

  const defaultFooter =
    template === 'modern'
      ? 'No account required.'
      : template === 'minimal'
        ? `Thank you for working with ${draft.businessName.trim() || 'us'}.`
        : 'Thank you for your business. Payment is due by the date shown above.';
  const footer = applyInvoiceAttribution(
    {
      title: 'INVOICE',
      footer:
        normalizedBranding.hidePaidQuickFooter && template === 'modern'
          ? 'Thank you for your business.'
          : defaultFooter,
    },
    normalizedBranding.hidePaidQuickFooter,
  ).footer;
  const accentColor =
    normalizeHexColor(normalizedOptions.accentColor) ?? normalizedBranding.invoiceAccentColor;
  const logoDataUrl = normalizedBranding.logoDataUrl ?? normalizedOptions.logoDataUrl ?? undefined;
  const splitNotes = splitPaymentInstructions(draft.notes);
  const layout: InvoiceLayout = {
    version: 1,
    kind: 'invoice',
    template,
    ...(accentColor ? { accentColor } : {}),
    ...(logoDataUrl ? { logoDataUrl } : {}),
    language: 'en',
    business: {
      name: effectiveInvoiceBusinessName(draft.businessName, context.fallbackBusinessName),
      contact: draft.businessContact.trim(),
      address: draft.businessAddress.trim(),
    },
    client: {
      name: draft.clientName.trim(),
      contact: draft.clientContact.trim(),
      address: draft.clientAddress.trim(),
    },
    number: draft.invoiceNumber.trim() || 'Draft',
    issueDate: draft.issueDate,
    dueDate: draft.dueDate,
    paymentTerms: paymentTermsLabel,
    currency: normalizedOptions.currency,
    lineItems: draft.lineItems.map((item, index) => ({
      description: item.description.trim() || 'Line item',
      quantity: parseQuantity(item.quantity) ?? 0,
      unitAmountCents: parseMoneyToCents(item.rate) ?? 0,
      amountCents: totals.lineAmountsCents[index] ?? 0,
    })),
    subtotalCents: totals.subtotalCents,
    discountCents,
    taxRatePercent: parsePercent(draft.taxRate) ?? 0,
    taxCents: totals.taxCents,
    adjustments: [],
    totalCents: totals.totalCents,
    amountPaidCents: 0,
    balanceDueCents: totals.totalCents,
    paymentInstructions: splitNotes.instructions,
    notes: splitNotes.notes,
  };
  const documentSpec: InvoiceDocumentSpec = {
    title:
      template === 'modern'
        ? draft.businessName.trim() || 'PaidQuick invoice'
        : template === 'minimal'
          ? `Invoice ${draft.invoiceNumber.trim() || 'Draft'}`
          : 'INVOICE',
    subtitle:
      template === 'modern'
        ? `Invoice ${draft.invoiceNumber.trim() || 'Draft'} | Prepared for ${draft.clientName.trim() || 'your client'}`
        : template === 'minimal'
          ? `${draft.businessName.trim() || 'Your business'} | ${draft.clientName.trim() || 'Your client'}`
          : sender,
    meta:
      template === 'modern'
        ? [
            { label: 'Bill to', value: recipient || 'Client details to be added' },
            { label: 'From', value: sender || 'Business details to be added' },
            ...commonMeta,
          ]
        : template === 'minimal'
          ? [
              {
                label: 'Payment terms',
                value: invoicePaymentTermsLabel(
                  context.paymentTermsDays ??
                    paymentTermsDaysBetween(draft.issueDate, draft.dueDate) ??
                    14,
                ),
              },
              { label: 'Due', value: draft.dueDate || 'Not set' },
              { label: 'Bill to', value: recipient || 'Client details to be added' },
              { label: 'From', value: sender || 'Business details to be added' },
            ]
          : [
              ...commonMeta,
              { label: 'Bill to', value: recipient || 'Client details to be added' },
              { label: 'From', value: sender || 'Business details to be added' },
            ],
    lineItems,
    totalCents: totals.totalCents,
    notes: [taxSummary, draft.notes.trim()].filter(Boolean).join('\n'),
    footer,
    currency: normalizedOptions.currency,
    ...(logoDataUrl ? { logoDataUrl } : {}),
    ...(accentColor ? { invoiceAccentColor: accentColor } : {}),
    hidePaidQuickFooter: normalizedBranding.hidePaidQuickFooter,
    layout,
  };

  const safeNumber = (draft.invoiceNumber.trim() || 'draft').replace(/[^a-zA-Z0-9-]+/g, '-');
  return {
    documentSpec,
    fileName: `paidquick-invoice-${safeNumber}.pdf`,
    totals,
    accentColor,
  };
}
