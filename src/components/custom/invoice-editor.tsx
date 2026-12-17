// @polsia:user-owned — interactive no-signup invoice editor.
'use client';

import { ChevronDown, Download, Eye, Lock, Plus, Save, Trash2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import posthog from 'posthog-js';
import type { ChangeEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DocumentLanguageToggle } from '@/components/custom/document-language-select';
import { FreeInvoiceEmailOptIn } from '@/components/custom/free-invoice-email-opt-in';
import { FreeInvoiceSave } from '@/components/custom/free-invoice-save';
import { FreeReminderMessages } from '@/components/custom/free-reminder-messages';
import { HowToLink } from '@/components/custom/how-to-link';
import { InvoiceDownloadSignupPrompt } from '@/components/custom/invoice-download-signup-prompt';
import { InvoicePaperPreview } from '@/components/custom/invoice-paper-preview';
import { InvoiceSendDialog } from '@/components/custom/invoice-send-dialog';
import { JobAttachmentsManager } from '@/components/custom/job-attachments-manager';
import { PdfDownloadButton } from '@/components/custom/pdf-download-button';
import { SavedClientPicker } from '@/components/custom/saved-client-picker';
import { SharePdfButton } from '@/components/custom/share-pdf-button';
import { UiLanguageSwitch, useUiLanguage } from '@/components/custom/ui-language';
import { apiFetch } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import {
  localizeDocumentSpec,
  localizedInvoicePaymentTerms,
} from '@/lib/business/document-language';
import { runEstimateDraftSave } from '@/lib/business/estimate-draft-flow';
import { isInAppBrowser } from '@/lib/business/in-app-browser';
import {
  buildInvoiceDocument,
  calculateInvoiceTotals,
  DEFAULT_INVOICE_EDITOR_OPTIONS,
  formatInvoiceMoney,
  hasMeaningfulInvoiceDraft,
  hasMeaningfulInvoiceOptions,
  INVOICE_DRAFT_STORAGE_KEY,
  type InvoiceBrandingPreference,
  type InvoiceDraft,
  type InvoiceEditorOptions,
  type InvoiceLineDraft,
  type InvoiceTemplate,
  type InvoiceValidationErrors,
  invoiceNumberForRestoredDraft,
  isValidLogoDataUrl,
  MAX_LOGO_BYTES,
  type PaymentInstructionMethod,
  parseInvoiceDraft,
  parseMoneyToCents,
  refreshRestoredDraftDates,
  resolvePaymentInstruction,
  SUPPORTED_CURRENCIES,
  serializeInvoiceDraft,
  validateInvoice,
} from '@/lib/business/invoice';
import {
  addInvoiceDays,
  dueDateForPaymentTerms,
  formatInvoiceNumber,
  INVOICE_TERM_OPTIONS,
  invoicePaymentTermsLabel,
  paymentTermsDaysBetween,
} from '@/lib/business/invoice-defaults';
import { applySavedServiceToLine } from '@/lib/business/invoice-services';
import {
  FREE_INVOICE_TEMPLATE,
  INVOICE_ACCENT_SWATCHES,
  INVOICE_TEMPLATES,
} from '@/lib/business/invoice-templates';
import { trackProductEvent } from '@/lib/business/product-events-client';
import { markPwaInstallEligible } from '@/lib/business/pwa';
import { TRADE_STARTER_OPTIONS, tradeStarterOption } from '@/lib/business/trade-starter-options';
import {
  type DescriptionTranslationStatus,
  descriptionTranslationResponseSchema,
  descriptionTranslationStatusSchema,
} from '@/lib/contracts/description-translation';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import {
  type EstimateDetail,
  estimateDetailResponseSchema,
  estimateMutationResponseSchema,
} from '@/lib/contracts/estimate';
import {
  hostedInvoiceDuplicateResponseSchema,
  type PaymentRequest,
} from '@/lib/contracts/hosted-invoice';
import { invoiceBrandingResponseSchema } from '@/lib/contracts/invoice-branding';
import { invoiceDefaultsResponseSchema } from '@/lib/contracts/invoice-defaults';
import {
  type PaymentInstructions,
  paymentSettingsResponseSchema,
} from '@/lib/contracts/invoice-payments';
import {
  invoiceServiceCreateSchema,
  invoiceServiceListResponseSchema,
  invoiceServiceMutationResponseSchema,
  type SavedInvoiceService,
} from '@/lib/contracts/invoice-services';
import {
  type InvoiceUsageResponse,
  invoiceUsageResponseSchema,
} from '@/lib/contracts/invoice-usage';
import type { JobAttachmentTarget } from '@/lib/contracts/job-attachments';
import type { SavedClientItem } from '@/lib/contracts/saved-client';
import { translateUiMessage, uiCopy } from '@/lib/i18n/ui-copy';
import type { UiLanguage } from '@/lib/i18n/ui-language';
import { readInvoiceLayout } from '@/lib/pdf/invoice-layout';
import styles from './invoice-editor.module.css';

function dateValue(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

function initialDraft(): InvoiceDraft {
  return {
    businessName: '',
    businessContact: '',
    businessAddress: '',
    clientName: '',
    clientContact: '',
    clientAddress: '',
    invoiceNumber: `INV-${dateValue().replaceAll('-', '')}`,
    issueDate: dateValue(),
    dueDate: dateValue(14),
    taxRate: '0',
    notes: '',
    lineItems: [{ id: 'line-1', description: '', quantity: '1', rate: '' }],
  };
}

/** Line id -> sample rate for freshly filled trade starter lines (rates left blank are skipped). */
function exampleRatesFor(lines: readonly { id: string; rate: string }[]): Record<string, string> {
  return Object.fromEntries(
    lines.filter((line) => line.rate.trim()).map((line) => [line.id, line.rate]),
  );
}

/** Most common trades shown as one-tap buttons; the rest sit under "More trades". */
const TOP_TRADE_COUNT = 6;

const MORE_OPTIONS_STORAGE_KEY = 'paidquick.invoice-more-options-open';
const TRADE_PREFILL_STORAGE_KEY = 'paidquick:trade-prefill';

/** Fields that live under "More options"; a validation error there opens the section. */
const MORE_OPTIONS_ERROR_KEYS = [
  'invoiceNumber',
  'issueDate',
  'dueDate',
  'taxRate',
  'currency',
  'discount',
  'logo',
  'clientContact',
];

const FREE_INVOICE_USAGE: InvoiceUsageResponse = {
  activePro: false,
  limit: null,
  used: 0,
  remaining: null,
  periodKey: null,
};

const DEFAULT_ESTIMATE_NUMBER = formatInvoiceNumber('EST', 1001);

const paymentInstructionMethods: {
  id: PaymentInstructionMethod;
  label: string;
}[] = [
  { id: 'venmo', label: 'Venmo' },
  { id: 'cash-app', label: 'Cash App' },
  { id: 'zelle', label: 'Zelle' },
  { id: 'paypal', label: 'PayPal' },
];

function FieldError({ message, id }: { message?: string; id: string }) {
  const { language } = useUiLanguage();
  return message ? (
    <p id={id} className={styles.error} role="alert">
      {translateUiMessage(message, language)}
    </p>
  ) : null;
}

function termsLabel(label: string, language: UiLanguage): string {
  return language === 'es' ? localizedInvoicePaymentTerms(label, 'es') : label;
}

function reindexLineErrors(
  errors: InvoiceValidationErrors,
  removedIndex: number,
): InvoiceValidationErrors {
  const next: InvoiceValidationErrors = {};
  for (const [key, message] of Object.entries(errors)) {
    const match = /^lineItems\.(\d+)\.(description|quantity|rate)$/.exec(key);
    if (!match) {
      if (key !== 'lineItems') next[key] = message;
      continue;
    }

    const index = Number(match[1]);
    if (index === removedIndex) continue;
    const nextIndex = index > removedIndex ? index - 1 : index;
    next[`lineItems.${nextIndex}.${match[2]}`] = message;
  }
  return next;
}

type SavedServiceLoadState = 'loading' | 'ready' | 'unavailable';
type EstimateLoadState = 'idle' | 'loading' | 'ready' | 'error';

interface InvoiceEditorProps {
  compactStart?: boolean;
}

type EditorCopy = ReturnType<typeof uiCopy>['editor'];

/** "your client name, an item description and a price" from the current errors (null if none). */
/** E12: the client name printed on an invoice PDF when the field is left empty. */
export function defaultClientName(language: DocumentLanguage): string {
  return language === 'es' ? 'Cliente' : 'Client';
}

/** E12: invoice drafts download with "Client" instead of being blocked for an empty name. */
export function withDefaultClientName<T extends { clientName: string }>(
  draft: T,
  mode: 'invoice' | 'estimate',
  language: DocumentLanguage,
): T {
  if (mode !== 'invoice' || draft.clientName.trim()) return draft;
  return { ...draft, clientName: defaultClientName(language) };
}

/**
 * E12: download checks for the free invoice. Client name is never required for the invoice PDF
 * (it prints "Client"); estimates keep requiring it. Line items still need a description and a price.
 */
export function downloadErrors(
  errors: InvoiceValidationErrors,
  mode: 'invoice' | 'estimate',
): InvoiceValidationErrors {
  if (mode !== 'invoice' || !errors.clientName) return errors;
  const next = { ...errors };
  delete next.clientName;
  return next;
}

export function missingInfoList(
  errors: InvoiceValidationErrors,
  t: Pick<EditorCopy, 'missingParts' | 'missingAnd'>,
): string | null {
  const keys = Object.keys(errors).filter((key) => errors[key as keyof typeof errors]);
  if (keys.length === 0) return null;
  const parts: string[] = [];
  if (keys.includes('clientName')) parts.push(t.missingParts.client);
  if (keys.some((key) => key === 'lineItems' || key.endsWith('.description'))) {
    parts.push(t.missingParts.description);
  }
  if (keys.some((key) => key.endsWith('.quantity'))) parts.push(t.missingParts.quantity);
  if (keys.some((key) => key.endsWith('.rate'))) parts.push(t.missingParts.price);
  if (
    keys.some((key) =>
      ['invoiceNumber', 'issueDate', 'dueDate', 'taxRate', 'currency', 'discount', 'logo'].includes(
        key,
      ),
    )
  ) {
    parts.push(t.missingParts.details);
  }
  if (parts.length === 0) parts.push(t.missingParts.details);
  return parts.length === 1
    ? (parts[0] ?? '')
    : `${parts.slice(0, -1).join(', ')} ${t.missingAnd} ${parts[parts.length - 1]}`;
}

/** "Add your client name, an item description and a price." from the current errors. */
export function describeMissingInfo(
  errors: InvoiceValidationErrors,
  t: Pick<EditorCopy, 'missingParts' | 'missingInfo' | 'missingAnd'>,
): string | null {
  const list = missingInfoList(errors, t);
  return list === null ? null : t.missingInfo(list);
}

/** Compact list for the phone Download bar: "Client name · Price". */
export function missingInfoShortList(
  errors: InvoiceValidationErrors,
  t: Pick<EditorCopy, 'stickyParts'>,
): string | null {
  const codes = Object.keys(errors).some((key) => errors[key as keyof typeof errors])
    ? missingInfoReason(errors).split(',')
    : [];
  if (codes.length === 0) return null;
  return codes.map((code) => t.stickyParts[code as keyof EditorCopy['stickyParts']]).join(' · ');
}

/** Short, contact-free reason codes for the download_blocked event (e.g. "client,price"). */
export function missingInfoReason(errors: InvoiceValidationErrors): string {
  const keys = Object.keys(errors).filter((key) => errors[key as keyof typeof errors]);
  const codes: string[] = [];
  if (keys.includes('clientName')) codes.push('client');
  if (keys.some((key) => key === 'lineItems' || key.endsWith('.description')))
    codes.push('description');
  if (keys.some((key) => key.endsWith('.quantity'))) codes.push('quantity');
  if (keys.some((key) => key.endsWith('.rate'))) codes.push('price');
  if (keys.some((key) => !key.startsWith('lineItems') && key !== 'clientName'))
    codes.push('details');
  return codes.join(',') || 'details';
}

export function InvoiceEditor({ compactStart = false }: InvoiceEditorProps) {
  const { data: session, isPending: sessionPending } = useSession();
  const { language: uiLanguage } = useUiLanguage();
  const ui = uiCopy(uiLanguage);
  const t = ui.editor;
  const swatchName = (name: string) => (ui.colors as Record<string, string>)[name] ?? name;
  const copyRef = useRef(t);
  copyRef.current = t;
  const [draft, setDraft] = useState<InvoiceDraft>(() => initialDraft());
  const [template, setTemplate] = useState<InvoiceTemplate>('classic');
  // A Spanish UI starts with a Spanish customer document; the two can be changed separately.
  const [documentLanguage, setDocumentLanguage] = useState<DocumentLanguage>(uiLanguage);
  // True once the visitor picks the invoice language in the form (or a saved client sets it).
  // Only then is it saved with the draft; otherwise the invoice follows the site language, so
  // the header "English / Español" link (which reloads the page) switches the invoice too.
  const [documentLanguagePinned, setDocumentLanguagePinned] = useState(false);
  const [savedClientId, setSavedClientId] = useState('');
  const [errors, setErrors] = useState<InvoiceValidationErrors>({});
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [wasRestored, setWasRestored] = useState(false);
  const [invoiceBranding, setInvoiceBranding] = useState<InvoiceBrandingPreference | null>(null);
  const [invoiceUsage, setInvoiceUsage] = useState<InvoiceUsageResponse | null>(null);
  const [moreOptionsOpen, setMoreOptionsOpen] = useState(false);
  // The trade the visitor picked (or arrived with via /invoice?trade=), shown as a chip.
  const [selectedTrade, setSelectedTrade] = useState<string | null>(null);
  const [tradePickerOpen, setTradePickerOpen] = useState(false);
  // Line id -> the sample price a trade starter filled in, until the user changes or keeps it.
  const [exampleRates, setExampleRates] = useState<Record<string, string>>({});
  const [examplePriceBlocked, setExamplePriceBlocked] = useState(false);
  const [languageKeptNote, setLanguageKeptNote] = useState(false);
  // Typed descriptions left as written after a language switch, offered for translation.
  const [translationOffer, setTranslationOffer] = useState<{
    ids: string[];
    from: DocumentLanguage;
    to: DocumentLanguage;
  } | null>(null);
  const [translationStatus, setTranslationStatus] = useState<DescriptionTranslationStatus | null>(
    null,
  );
  const [translationReview, setTranslationReview] = useState<
    { id: string; original: string; translated: string }[] | null
  >(null);
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [downloadedOnce, setDownloadedOnce] = useState(false);
  // Counts finished free downloads so the optional email opt-in can save right after one.
  const [downloadCount, setDownloadCount] = useState(0);
  const [inAppBrowser, setInAppBrowser] = useState(false);
  const [invoiceUsageState, setInvoiceUsageState] = useState<'loading' | 'ready' | 'unavailable'>(
    'loading',
  );
  const [paymentSettings, setPaymentSettings] = useState<PaymentInstructions | null>(null);
  const [defaultPaymentTermsDays, setDefaultPaymentTermsDays] = useState(14);
  const [paymentTermsDays, setPaymentTermsDays] = useState(14);
  const [nextInvoiceNumber, setNextInvoiceNumber] = useState<string | null>(null);
  const [nextEstimateNumber, setNextEstimateNumber] = useState<string | null>(null);
  const [invoiceOptions, setInvoiceOptions] = useState<InvoiceEditorOptions>(() => ({
    ...DEFAULT_INVOICE_EDITOR_OPTIONS,
  }));
  const [savedServices, setSavedServices] = useState<SavedInvoiceService[]>([]);
  const [savedServiceLoadState, setSavedServiceLoadState] =
    useState<SavedServiceLoadState>('loading');
  const [proToolsAvailable, setProToolsAvailable] = useState(false);
  const [duplicateMessage, setDuplicateMessage] = useState<string | null>(null);
  const [savingServiceLineId, setSavingServiceLineId] = useState<string | null>(null);
  const [serviceName, setServiceName] = useState('');
  const [serviceError, setServiceError] = useState<string | null>(null);
  const [paymentRequestKind, setPaymentRequestKind] = useState<'none' | 'deposit' | 'partial'>(
    'none',
  );
  const [paymentRequestAmount, setPaymentRequestAmount] = useState('');
  const [paymentRequestError, setPaymentRequestError] = useState<string | null>(null);
  const [editorMode, setEditorMode] = useState<'invoice' | 'estimate'>('invoice');
  const [estimateId, setEstimateId] = useState<string | null>(null);
  // Pro job photos/attachments: kept on an unsaved draft until the invoice or estimate is saved.
  const [attachmentDraftId] = useState(() => crypto.randomUUID());
  const [attachedInvoiceId, setAttachedInvoiceId] = useState<string | null>(null);
  // Missing-info guidance: jump to the first invalid field and explain next to Download.
  const [missingInfoShown, setMissingInfoShown] = useState(false);
  const [focusErrorTick, setFocusErrorTick] = useState(0);
  const downloadBlockedTracked = useRef(false);
  const downloadDefaultsTracked = useRef(false);
  const downloadSourceRef = useRef<'main' | 'sticky'>('main');
  const previewPanelRef = useRef<HTMLElement>(null);
  const formPanelRef = useRef<HTMLElement>(null);
  // Phone sticky Download bar: shown while the real Download button is off screen.
  const downloadRowRef = useRef<HTMLDivElement>(null);
  const [downloadInView, setDownloadInView] = useState(true);
  const [formFieldFocused, setFormFieldFocused] = useState(false);
  const [estimateStatus, setEstimateStatus] = useState<EstimateDetail['status'] | null>(null);
  const [estimateLoadState, setEstimateLoadState] = useState<EstimateLoadState>('idle');
  const [estimateMessage, setEstimateMessage] = useState<string | null>(null);
  const [estimateSaveBusy, setEstimateSaveBusy] = useState(false);
  const pendingEstimateCreateRef = useRef<{ key: string; payload: string } | null>(null);
  const editorModeRef = useRef<'invoice' | 'estimate'>('invoice');
  const initialDraftRef = useRef<InvoiceDraft>(draft);
  const initialOptionsRef = useRef<InvoiceEditorOptions>({
    ...DEFAULT_INVOICE_EDITOR_OPTIONS,
  });
  const nextLineId = useRef(2);
  const proLoadStarted = useRef(false);
  const invoiceStartedTracked = useRef(false);
  const previewTracked = useRef(false);
  const proStatusKnown = invoiceUsageState === 'ready';
  const hasSignedInUser = Boolean(session?.user);
  const activePro = invoiceUsage?.activePro === true && hasSignedInUser;
  const freeAccountNumberApplied = useRef(false);
  // Free tier: one basic template, no logo and the default accent. Pro unlocks the rest.
  const effectiveTemplate: InvoiceTemplate = activePro ? template : FREE_INVOICE_TEMPLATE;
  const attachmentTarget: JobAttachmentTarget = attachedInvoiceId
    ? { type: 'invoice', id: attachedInvoiceId }
    : editorMode === 'estimate' && estimateId
      ? { type: 'estimate', id: estimateId }
      : { type: 'draft', id: attachmentDraftId };
  const pdfEndpoint = !hasSignedInUser
    ? '/api/guest-invoice/download'
    : activePro
      ? `/api/invoice-pdf?attachments=${encodeURIComponent(`${attachmentTarget.type}:${attachmentTarget.id}`)}&lang=${documentLanguage}`
      : '/api/invoice-pdf';
  const effectiveOptions = useMemo<InvoiceEditorOptions>(
    () =>
      activePro ? invoiceOptions : { ...invoiceOptions, logoDataUrl: null, accentColor: null },
    [activePro, invoiceOptions],
  );
  const effectiveBranding = useMemo<InvoiceBrandingPreference | null>(
    () =>
      activePro || !invoiceBranding
        ? invoiceBranding
        : { ...invoiceBranding, invoiceAccentColor: null, logoDataUrl: null },
    [activePro, invoiceBranding],
  );
  // E12 (Dec 2026): an empty client name never blocks the invoice PDF; it prints "Client".
  const pdfDraft = useMemo(
    () => withDefaultClientName(draft, editorMode, documentLanguage),
    [draft, editorMode, documentLanguage],
  );
  const result = useMemo(
    () =>
      buildInvoiceDocument(pdfDraft, effectiveTemplate, effectiveBranding, effectiveOptions, {
        paymentTermsDays,
      }),
    [pdfDraft, effectiveOptions, effectiveTemplate, effectiveBranding, paymentTermsDays],
  );
  const totals = calculateInvoiceTotals(draft, invoiceOptions);
  // Free account (option 1): the invoice can be saved once it would pass the server's checks.
  const freeSaveReady =
    totals.totalCents > 0 && Object.keys(validateInvoice(pdfDraft, effectiveOptions)).length === 0;
  // Same localized layout the PDF gets, so the preview matches the download.
  const previewLayout = readInvoiceLayout(
    localizeDocumentSpec(result.documentSpec, documentLanguage, editorMode),
  );

  useEffect(() => {
    let mounted = true;
    void apiFetch('/api/invoice-branding', { schema: invoiceBrandingResponseSchema })
      .then((settings) => {
        if (mounted) setInvoiceBranding(settings);
      })
      .catch(() => {
        // Anonymous and non-Pro visitors keep the neutral invoice default.
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (sessionPending) return;
    if (!hasSignedInUser) {
      // Guests are always on the free tier; there is no allowance to check.
      setInvoiceUsage(FREE_INVOICE_USAGE);
      setInvoiceUsageState('ready');
      return;
    }
    let mounted = true;
    setInvoiceUsageState('loading');
    void apiFetch('/api/invoice-usage', { schema: invoiceUsageResponseSchema })
      .then((usage) => {
        if (!mounted) return;
        setInvoiceUsage(usage);
        setInvoiceUsageState('ready');
      })
      .catch(() => {
        if (mounted) setInvoiceUsageState('unavailable');
      });
    return () => {
      mounted = false;
    };
  }, [hasSignedInUser, sessionPending]);

  useEffect(() => {
    setInAppBrowser(isInAppBrowser(window.navigator.userAgent));
  }, []);

  const toggleMoreOptions = (open: boolean) => {
    setMoreOptionsOpen(open);
    try {
      window.sessionStorage.setItem(MORE_OPTIONS_STORAGE_KEY, open ? 'true' : 'false');
    } catch {
      // The section still toggles when session storage is unavailable.
    }
  };

  useEffect(() => {
    let mounted = true;
    void apiFetch('/api/payment-settings', { schema: paymentSettingsResponseSchema })
      .then((settings) => {
        if (mounted) setPaymentSettings(settings);
      })
      .catch(() => {
        // Payment settings are optional; the editor remains usable without them.
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hasHydrated || wasRestored || !invoiceBranding?.logoDataUrl) return;
    setInvoiceOptions((current) =>
      current.logoDataUrl ? current : { ...current, logoDataUrl: invoiceBranding.logoDataUrl },
    );
  }, [hasHydrated, invoiceBranding, wasRestored]);

  // /es links to /invoice?lang=es so Spanish-speaking visitors start with a Spanish invoice.
  useEffect(() => {
    if (!hasHydrated) return;
    if (new URLSearchParams(window.location.search).get('lang') === 'es') {
      setDocumentLanguage('es');
    }
  }, [hasHydrated]);

  // /invoice?trade=lawn-care (homepage trade buttons, trade template pages) opens the editor with
  // that trade's typical line items, unless the visitor already has their own items in progress.
  const tradeParamApplied = useRef(false);
  useEffect(() => {
    if (!hasHydrated || tradeParamApplied.current) return;
    tradeParamApplied.current = true;
    const params = new URLSearchParams(window.location.search);
    const option = tradeStarterOption(params.get('trade') ?? '');
    if (!option) return;
    const language = params.get('lang') === 'es' ? 'es' : 'en';
    void import('@/lib/business/trade-starter-kits')
      .then(({ buildTradeStarterLines }) => {
        const lines = buildTradeStarterLines(option.slug, language);
        if (lines.length === 0) return;
        const signature = (items: readonly { description: string; rate: string }[]) =>
          items.map((item) => `${item.description.trim()}|${item.rate.trim()}`).join('\n');
        let lastPrefill: string | null = null;
        try {
          lastPrefill = window.sessionStorage.getItem(TRADE_PREFILL_STORAGE_KEY);
        } catch {
          // Storage can be unavailable; then only a blank draft is prefilled.
        }
        setDraft((current) => {
          const hasItems = current.lineItems.some(
            (item) => item.description.trim() || item.rate.trim(),
          );
          // Replace a blank draft, or one still exactly as an earlier trade link filled it.
          if (hasItems && signature(current.lineItems) !== lastPrefill) return current;
          const lineItems = lines.map((line) => {
            const id = `line-${nextLineId.current}`;
            nextLineId.current += 1;
            return { id, ...line };
          });
          setSelectedTrade(option.slug);
          setExampleRates(exampleRatesFor(lineItems));
          try {
            window.sessionStorage.setItem(TRADE_PREFILL_STORAGE_KEY, signature(lineItems));
          } catch {
            // Best effort.
          }
          return { ...current, lineItems };
        });
      })
      .catch(() => {
        // The trade shortcut is a convenience; the blank editor still works.
      });
  }, [hasHydrated]);

  useEffect(() => {
    if (!hasHydrated || proLoadStarted.current) return;
    proLoadStarted.current = true;
    let mounted = true;
    const duplicateId = new URLSearchParams(window.location.search).get('duplicate');
    const searchParams = new URLSearchParams(window.location.search);
    const estimateIdFromUrl = searchParams.get('estimateId');
    const estimateModeRequested =
      searchParams.get('mode') === 'estimate' || Boolean(estimateIdFromUrl);
    if (estimateModeRequested) {
      editorModeRef.current = 'estimate';
      setEditorMode('estimate');
      setDraft((current) => ({ ...current, invoiceNumber: DEFAULT_ESTIMATE_NUMBER }));
      setInvoiceOptions({ ...DEFAULT_INVOICE_EDITOR_OPTIONS });
      setPaymentRequestKind('none');
      setPaymentRequestAmount('');
      setEstimateLoadState(estimateIdFromUrl ? 'loading' : 'ready');
      setEstimateMessage(
        estimateIdFromUrl ? copyRef.current.estimateLoading : copyRef.current.estimatePrivate,
      );
    }
    const defaultsPromise = apiFetch('/api/invoice-defaults', {
      schema: invoiceDefaultsResponseSchema,
    })
      .then((response) => {
        if (!mounted) return response;
        setDefaultPaymentTermsDays(response.defaults.paymentTermsDays);
        setNextInvoiceNumber(response.nextNumber);
        setNextEstimateNumber(response.nextEstimateNumber);
        if (!duplicateId && !wasRestored) {
          setPaymentTermsDays(response.defaults.paymentTermsDays);
          setDraft((current) => {
            if (hasMeaningfulInvoiceDraft(current, template, initialDraftRef.current))
              return current;
            return {
              ...current,
              invoiceNumber:
                editorModeRef.current === 'estimate'
                  ? response.nextEstimateNumber
                  : response.nextNumber,
              dueDate: addInvoiceDays(current.issueDate, response.defaults.paymentTermsDays),
              notes: current.notes || response.defaults.defaultNotes,
            };
          });
        }
        return response;
      })
      .catch(() => null);
    void apiFetch('/api/invoice-services', { schema: invoiceServiceListResponseSchema })
      .then((response) => {
        if (mounted) {
          setSavedServices(response.items);
          setSavedServiceLoadState('ready');
          setProToolsAvailable(true);
        }
      })
      .catch(() => {
        if (mounted) setSavedServiceLoadState('unavailable');
      });
    if (duplicateId) {
      void apiFetch(`/api/invoices/${encodeURIComponent(duplicateId)}/duplicate`, {
        schema: hostedInvoiceDuplicateResponseSchema,
      })
        .then((source) =>
          defaultsPromise.then((defaults) => {
            if (!mounted) return;
            const issueDate = dateValue();
            const terms = source.paymentTermsDays ?? defaults?.defaults.paymentTermsDays ?? 14;
            setPaymentTermsDays(terms);
            const freshDraft = {
              ...source.draft,
              issueDate,
              dueDate: addInvoiceDays(issueDate, terms),
              invoiceNumber:
                source.draft.invoiceNumber || defaults?.nextNumber || formatInvoiceNumber('INV', 1),
            };
            setDraft(freshDraft);
            setTemplate(source.template);
            setDocumentLanguage(source.language);
            setSavedClientId(source.savedClientId ?? '');
            setInvoiceOptions(source.options);
            setPaymentRequestKind(source.paymentRequest?.kind ?? 'none');
            setPaymentRequestAmount(
              source.paymentRequest ? (source.paymentRequest.amountCents / 100).toFixed(2) : '',
            );
            setDuplicateMessage(
              source.source === 'reconstructed'
                ? copyRef.current.reconstructed
                : copyRef.current.duplicated,
            );
            setErrors({});
          }),
        )
        .catch(() => {
          if (mounted) setDuplicateMessage(copyRef.current.duplicateFailed);
        });
    }
    if (estimateIdFromUrl) {
      void apiFetch(`/api/estimates/${encodeURIComponent(estimateIdFromUrl)}`, {
        schema: estimateDetailResponseSchema,
      })
        .then((response) => {
          if (!mounted) return;
          setEstimateId(response.item.id);
          setEstimateStatus(response.item.status);
          setDraft({
            ...response.item.draft,
            clientContact: response.item.draft.clientContact || response.item.clientEmail,
          });
          setTemplate(response.item.template);
          setDocumentLanguage(response.item.language);
          setSavedClientId(response.item.savedClientId ?? '');
          setInvoiceOptions({ ...DEFAULT_INVOICE_EDITOR_OPTIONS });
          setPaymentRequestKind('none');
          setPaymentRequestAmount('');
          setWasRestored(false);
          setErrors({});
          setEstimateLoadState('ready');
          setEstimateMessage(
            response.item.status === 'draft'
              ? copyRef.current.estimateReopened(response.item.estimateNumber)
              : copyRef.current.estimateLocked(response.item.estimateNumber, response.item.status),
          );
        })
        .catch((error) => {
          if (!mounted) return;
          setEstimateLoadState('error');
          const cause = error instanceof Error ? error.cause : undefined;
          setEstimateMessage(
            cause && typeof cause === 'object' && 'error' in cause
              ? String(cause.error)
              : copyRef.current.estimateLoadFailed,
          );
        });
    }
    return () => {
      mounted = false;
    };
  }, [hasHydrated, template, wasRestored]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: restores the saved draft once on mount; the page language at mount decides an unpinned draft's invoice language.
  useEffect(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const estimateModeRequested =
        searchParams.get('mode') === 'estimate' || Boolean(searchParams.get('estimateId'));
      const storedDraft = window.localStorage.getItem(INVOICE_DRAFT_STORAGE_KEY);
      if (storedDraft && !estimateModeRequested) {
        const parsed = parseInvoiceDraft(storedDraft);
        if (parsed) {
          const restoredLanguage = parsed.language ?? uiLanguage;
          const fresh = initialDraft();
          const restoredDraft = refreshRestoredDraftDates(parsed.draft, fresh);
          setDraft({
            ...restoredDraft,
            invoiceNumber: invoiceNumberForRestoredDraft(
              restoredDraft.invoiceNumber,
              fresh.invoiceNumber,
            ),
          });
          setDocumentLanguage(restoredLanguage);
          setDocumentLanguagePinned(Boolean(parsed.language));
          // Untouched trade sample lines follow the invoice language, so an English page never
          // restores Spanish sample items (or the reverse). Typed text stays as written.
          void import('@/lib/business/trade-starter-kits')
            .then(({ translateTradeStarterDescription }) => {
              setDraft((current) => {
                let changed = false;
                const lineItems = current.lineItems.map((item) => {
                  const other = translateTradeStarterDescription(
                    item.description,
                    restoredLanguage,
                  );
                  if (other === null || other === item.description) return item;
                  changed = true;
                  return { ...item, description: other };
                });
                return changed ? { ...current, lineItems } : current;
              });
            })
            .catch(() => {
              // Sample lines keep their text if the catalog can't load.
            });
          setTemplate(parsed.template);
          setInvoiceOptions(parsed.options);
          setWasRestored(true);
          const restoredTerms = paymentTermsDaysBetween(
            restoredDraft.issueDate,
            restoredDraft.dueDate,
          );
          if (restoredTerms !== null) setPaymentTermsDays(restoredTerms);
          const highestLineNumber = parsed.draft.lineItems.reduce((highest, item) => {
            const match = /^line-(\d+)$/.exec(item.id);
            return match ? Math.max(highest, Number(match[1])) : highest;
          }, 1);
          nextLineId.current = highestLineNumber + 1;
        } else {
          window.localStorage.removeItem(INVOICE_DRAFT_STORAGE_KEY);
        }
      }
    } catch {
      // Private browsing and disabled storage should leave the editor usable.
    } finally {
      try {
        if (window.sessionStorage.getItem(MORE_OPTIONS_STORAGE_KEY) === 'true') {
          setMoreOptionsOpen(true);
        }
      } catch {
        // More options simply starts collapsed.
      }
      setHasHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;

    try {
      if (
        hasMeaningfulInvoiceDraft(draft, template, initialDraftRef.current) ||
        hasMeaningfulInvoiceOptions(invoiceOptions, initialOptionsRef.current)
      ) {
        window.localStorage.setItem(
          INVOICE_DRAFT_STORAGE_KEY,
          serializeInvoiceDraft(
            draft,
            template,
            invoiceOptions,
            documentLanguagePinned ? documentLanguage : undefined,
          ),
        );
      } else {
        window.localStorage.removeItem(INVOICE_DRAFT_STORAGE_KEY);
      }
    } catch {
      // Quota errors and unavailable storage should not interrupt editing.
    }
  }, [documentLanguage, documentLanguagePinned, draft, hasHydrated, invoiceOptions, template]);

  useEffect(() => {
    if (!hasHydrated || editorMode !== 'invoice' || previewTracked.current) return;
    previewTracked.current = true;
    void trackProductEvent('preview', { dedupeHint: 'invoice-preview' });
  }, [editorMode, hasHydrated]);

  // Is description translation switched on (server has its key), and how many free uses are left?
  useEffect(() => {
    if (!hasHydrated) return;
    let mounted = true;
    void apiFetch('/api/translate-descriptions', { schema: descriptionTranslationStatusSchema })
      .then((status) => {
        if (mounted) setTranslationStatus(status);
      })
      .catch(() => {
        // Without the status the translate button simply stays hidden.
      });
    return () => {
      mounted = false;
    };
  }, [hasHydrated]);

  useEffect(() => {
    if (!focusErrorTick) return;
    const frame = window.requestAnimationFrame(() => {
      const target = formPanelRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (!target) return;
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
      target.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [focusErrorTick]);

  useEffect(() => {
    if (missingInfoShown && Object.keys(errors).length === 0) setMissingInfoShown(false);
  }, [errors, missingInfoShown]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the Download row remounts when the mode or session state changes.
  useEffect(() => {
    const row = downloadRowRef.current;
    if (!row || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setDownloadInView(Boolean(entry?.isIntersecting)),
      { rootMargin: '0px 0px -24px 0px' },
    );
    observer.observe(row);
    return () => observer.disconnect();
  }, [editorMode, sessionPending]);

  const stickyBarVisible =
    editorMode === 'invoice' &&
    hasHydrated &&
    !sessionPending &&
    !downloadInView &&
    !formFieldFocused;

  useEffect(() => {
    // Lets other fixed elements (the privacy-choices button) sit above the bar on phones.
    const root = document.documentElement;
    const phone = window.matchMedia?.('(max-width: 760px)').matches ?? false;
    root.style.setProperty('--pq-sticky-offset', stickyBarVisible && phone ? '4.5rem' : '0px');
    return () => root.style.setProperty('--pq-sticky-offset', '0px');
  }, [stickyBarVisible]);

  const markInvoiceStarted = () => {
    if (editorMode !== 'invoice' || invoiceStartedTracked.current) return;
    invoiceStartedTracked.current = true;
    void trackProductEvent('invoice_started', { dedupeHint: 'invoice-editor' });
  };

  // D-1217-1 (Dec 17, 2026): a free account's Save invoice always takes the account's next running
  // number, so the preview shows that number before saving instead of a restored or guest number.
  useEffect(() => {
    if (freeAccountNumberApplied.current) return;
    if (!hasSignedInUser || !proStatusKnown || activePro || editorMode !== 'invoice') return;
    if (!nextInvoiceNumber) return;
    freeAccountNumberApplied.current = true;
    setDraft((current) =>
      current.invoiceNumber === nextInvoiceNumber
        ? current
        : { ...current, invoiceNumber: nextInvoiceNumber },
    );
  }, [hasSignedInUser, proStatusKnown, activePro, editorMode, nextInvoiceNumber]);

  const updateDraft = <K extends keyof InvoiceDraft>(key: K, value: InvoiceDraft[K]) => {
    markInvoiceStarted();
    setDraft((current) => ({ ...current, [key]: value }));
    if (key === 'clientName' || key === 'clientContact') setSavedClientId('');
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const selectSavedClient = (client: SavedClientItem | null) => {
    setSavedClientId(client?.id ?? '');
    if (!client) return;
    setDraft((current) => ({
      ...current,
      clientName: client.company?.trim() || client.name,
      clientContact: client.email ?? '',
    }));
    setDocumentLanguage(client.language);
    setDocumentLanguagePinned(true);
  };

  const paymentInstructionText = (method: PaymentInstructionMethod) =>
    resolvePaymentInstruction(method, draft.invoiceNumber, paymentSettings?.cashApp) ?? '';

  const applyPaymentInstructions = (method: PaymentInstructionMethod) => {
    const instructions = paymentInstructionText(method);
    if (!instructions) return;

    updateDraft('notes', instructions);
    if (method === 'cash-app') {
      toast.success(paymentSettings?.cashApp?.trim() ? t.cashAppAdded : t.cashAppPlaceholder);
    }
  };

  const updateIssueDate = (issueDate: string) => {
    markInvoiceStarted();
    setDraft((current) => ({
      ...current,
      issueDate,
      dueDate: dueDateForPaymentTerms(issueDate, paymentTermsDays),
    }));
    setErrors((current) => {
      const next = { ...current };
      delete next.issueDate;
      delete next.dueDate;
      return next;
    });
  };

  const updateDueDate = (dueDate: string) => {
    updateDraft('dueDate', dueDate);
    const customTerms = paymentTermsDaysBetween(draft.issueDate, dueDate);
    if (customTerms !== null) setPaymentTermsDays(customTerms);
  };

  const updatePaymentTerms = (value: string) => {
    const nextDays = Number(value);
    if (!Number.isInteger(nextDays)) return;
    setPaymentTermsDays(nextDays);
    updateDraft('dueDate', dueDateForPaymentTerms(draft.issueDate, nextDays));
  };

  const updateLine = (id: string, key: keyof Omit<InvoiceLineDraft, 'id'>, value: string) => {
    markInvoiceStarted();
    const lineIndex = draft.lineItems.findIndex((item) => item.id === id);
    if (key === 'rate') keepExamplePrice(id);
    setDraft((current) => ({
      ...current,
      lineItems: current.lineItems.map((item) =>
        item.id === id ? { ...item, [key]: value } : item,
      ),
    }));
    if (lineIndex >= 0) {
      setErrors((current) => {
        const next = { ...current };
        delete next[`lineItems.${lineIndex}.${key}`];
        return next;
      });
    }
  };

  const updateInvoiceOption = <K extends keyof InvoiceEditorOptions>(
    key: K,
    value: InvoiceEditorOptions[K],
  ) => {
    markInvoiceStarted();
    setInvoiceOptions((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const handleLogoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (file.type !== 'image/png' && file.type !== 'image/jpeg') {
      setErrors((current) => ({ ...current, logo: t.logoType }));
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setErrors((current) => ({ ...current, logo: t.logoSize }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string' || !isValidLogoDataUrl(reader.result)) {
        setErrors((current) => ({ ...current, logo: t.logoRead }));
        return;
      }
      updateInvoiceOption('logoDataUrl', reader.result);
    };
    reader.onerror = () => {
      setErrors((current) => ({ ...current, logo: t.logoRead }));
    };
    reader.readAsDataURL(file);
  };

  const addLine = () => {
    markInvoiceStarted();
    const id = `line-${nextLineId.current}`;
    nextLineId.current += 1;
    setDraft((current) => ({
      ...current,
      lineItems: [...current.lineItems, { id, description: '', quantity: '1', rate: '' }],
    }));
    setErrors((current) => {
      const next = { ...current };
      delete next.lineItems;
      return next;
    });
  };

  /** Replaces the line items with a trade's typical items (sample prices, all editable). */
  const applyTradeStarter = async (slug: string) => {
    const option = tradeStarterOption(slug);
    if (!option) return;
    try {
      const { buildTradeStarterLines } = await import('@/lib/business/trade-starter-kits');
      const lines = buildTradeStarterLines(option.slug, documentLanguage);
      if (lines.length === 0) return;
      markInvoiceStarted();
      const previous = draft.lineItems;
      const nextItems = lines.map((line) => {
        const id = `line-${nextLineId.current}`;
        nextLineId.current += 1;
        return { id, ...line };
      });
      setDraft((current) => ({ ...current, lineItems: nextItems }));
      setSelectedTrade(option.slug);
      setTradePickerOpen(false);
      setExampleRates(exampleRatesFor(nextItems));
      setExamplePriceBlocked(false);
      setErrors((current) => {
        const next = { ...current };
        for (const key of Object.keys(next)) {
          if (key.startsWith('lineItems')) delete next[key];
        }
        return next;
      });
      const hadContent = previous.some((item) => item.description.trim() || item.rate.trim());
      toast.success(
        t.tradeStarterApplied(option[uiLanguage]),
        hadContent
          ? {
              action: {
                label: t.tradeStarterUndo,
                onClick: () => setDraft((current) => ({ ...current, lineItems: previous })),
              },
            }
          : undefined,
      );
    } catch {
      toast.error(t.tradeStarterFailed);
    }
  };

  /** Clears the "Example price" flag on one line (the user typed a price or kept the sample). */
  const keepExamplePrice = (id: string) => {
    setExampleRates((current) => {
      if (!(id in current)) return current;
      const next = { ...current };
      delete next[id];
      return next;
    });
    setErrors((current) => {
      const index = draft.lineItems.findIndex((item) => item.id === id);
      const key = `lineItems.${index}.rate`;
      if (index < 0 || current[key] !== t.examplePriceError) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const isExamplePrice = (item: InvoiceLineDraft) =>
    exampleRates[item.id] !== undefined && exampleRates[item.id] === item.rate;

  /**
   * Switches the customer-document language. Trade starter lines the user hasn't edited switch
   * with it; anything they typed stays as written (and we say so, so nothing goes out half
   * translated without them knowing).
   */
  const changeDocumentLanguage = (next: DocumentLanguage) => {
    const previousLanguage = documentLanguage;
    setDocumentLanguage(next);
    if (next === previousLanguage) return;
    const lines = draft.lineItems;
    void import('@/lib/business/trade-starter-kits')
      .then(({ translateTradeStarterDescription }) => {
        let switched = 0;
        let kept = 0;
        const keptIds: string[] = [];
        const translated = new Map<string, string>();
        for (const item of lines) {
          if (!item.description.trim()) continue;
          const other = translateTradeStarterDescription(item.description, next);
          if (other === null) {
            kept += 1;
            keptIds.push(item.id);
          } else {
            switched += 1;
            if (other !== item.description) translated.set(item.id, other);
          }
        }
        if (translated.size > 0) {
          setDraft((current) => ({
            ...current,
            lineItems: current.lineItems.map((item) => {
              const other = translated.get(item.id);
              // Only swap a line that still reads exactly as it did when the switch was tapped.
              const original = lines.find((line) => line.id === item.id);
              return other && original && original.description === item.description
                ? { ...item, description: other }
                : item;
            }),
          }));
        }
        setLanguageKeptNote(kept > 0);
        setTranslationOffer(kept > 0 ? { ids: keptIds, from: previousLanguage, to: next } : null);
        setTranslationReview(null);
        setTranslationError(null);
        try {
          if (posthog.__loaded) {
            posthog.capture('document_language_changed', {
              from: previousLanguage,
              to: next,
              ui_language: uiLanguage,
              trade_lines_switched: switched,
              typed_lines_kept: kept,
            });
          }
        } catch {
          // Analytics must never interrupt the editor.
        }
      })
      .catch(() => {
        // The language still changes; only the trade-line swap is skipped.
      });
  };

  /** The visitor chose the invoice language in the form: keep it, even after a reload. */
  const pinDocumentLanguage = (next: DocumentLanguage) => {
    setDocumentLanguagePinned(true);
    changeDocumentLanguage(next);
  };

  const captureTranslationEvent = (event: string, properties: Record<string, unknown>) => {
    try {
      if (posthog.__loaded) posthog.capture(event, properties);
    } catch {
      // Analytics must never interrupt the editor.
    }
  };

  /** Sends the typed descriptions for translation; the result is shown for review first. */
  const requestTranslation = async () => {
    if (!translationOffer || translating) return;
    const items = translationOffer.ids
      .map((id) => draft.lineItems.find((item) => item.id === id))
      .filter((item): item is InvoiceLineDraft => Boolean(item?.description.trim()));
    if (items.length === 0) return;
    setTranslating(true);
    setTranslationError(null);
    try {
      const result = await apiFetch('/api/translate-descriptions', {
        method: 'POST',
        body: JSON.stringify({
          lines: items.map((item) => item.description.trim()),
          from: translationOffer.from,
          to: translationOffer.to,
        }),
        schema: descriptionTranslationResponseSchema,
      });
      setTranslationStatus((current) =>
        current ? { ...current, remaining: result.remaining } : current,
      );
      setTranslationReview(
        items.map((item, index) => ({
          id: item.id,
          original: item.description,
          translated: result.translations[index] ?? item.description,
        })),
      );
      captureTranslationEvent('descriptions_translated', {
        to: translationOffer.to,
        lines: items.length,
        remaining: result.remaining,
      });
    } catch (error) {
      const status = (error as { cause?: { error?: string } }).cause?.error;
      if (status === 'limit') {
        setTranslationStatus((current) => (current ? { ...current, remaining: 0 } : current));
      } else {
        setTranslationError(t.translateFailed);
      }
      captureTranslationEvent('descriptions_translation_failed', { reason: status ?? 'error' });
    } finally {
      setTranslating(false);
    }
  };

  const applyTranslation = () => {
    if (!translationReview) return;
    const byId = new Map(translationReview.map((row) => [row.id, row]));
    markInvoiceStarted();
    setDraft((current) => ({
      ...current,
      lineItems: current.lineItems.map((item) => {
        const row = byId.get(item.id);
        // Skip a line the user changed while the translation was open.
        return row && row.original === item.description && row.translated.trim()
          ? { ...item, description: row.translated.trim() }
          : item;
      }),
    }));
    captureTranslationEvent('descriptions_translation_applied', {
      lines: translationReview.length,
      edited: translationReview.filter((row) => row.translated !== row.original).length,
    });
    setTranslationReview(null);
    setTranslationOffer(null);
    setLanguageKeptNote(false);
  };

  const removeLine = (id: string) => {
    markInvoiceStarted();
    const removedIndex = draft.lineItems.findIndex((item) => item.id === id);
    if (removedIndex < 0) return;
    setDraft((current) => ({
      ...current,
      lineItems: current.lineItems.filter((item) => item.id !== id),
    }));
    setErrors((current) => reindexLineErrors(current, removedIndex));
  };

  const applySavedService = (lineId: string, serviceId: string) => {
    const service = savedServices.find((item) => item.id === serviceId);
    const lineIndex = draft.lineItems.findIndex((item) => item.id === lineId);
    const line = lineIndex >= 0 ? draft.lineItems[lineIndex] : undefined;
    if (!service || !line) return;
    markInvoiceStarted();
    const updatedLine = applySavedServiceToLine(line, service);
    setDraft((current) => ({
      ...current,
      lineItems: current.lineItems.map((item) => (item.id === lineId ? updatedLine : item)),
    }));
    setErrors((current) => {
      const next = { ...current };
      delete next[`lineItems.${lineIndex}.description`];
      delete next[`lineItems.${lineIndex}.quantity`];
      delete next[`lineItems.${lineIndex}.rate`];
      return next;
    });
  };

  const startSaveService = (line: InvoiceLineDraft) => {
    setSavingServiceLineId(line.id);
    setServiceName(line.description.trim());
    setServiceError(null);
  };

  const saveLineAsService = async (line: InvoiceLineDraft) => {
    const rateCents = parseMoneyToCents(line.rate);
    const parsed = invoiceServiceCreateSchema.safeParse({
      name: serviceName,
      description: line.description,
      rateCents,
    });
    if (!parsed.success) {
      setServiceError(parsed.error.issues[0]?.message ?? t.serviceInvalid);
      return;
    }
    try {
      const response = await apiFetch('/api/invoice-services', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
        schema: invoiceServiceMutationResponseSchema,
      });
      setSavedServices((current) => [response.item, ...current]);
      setSavingServiceLineId(null);
      setServiceName('');
      setServiceError(null);
      toast.success(t.serviceSaved);
    } catch {
      setServiceError(t.serviceSaveFailed);
      toast.error(t.serviceSaveFailedToast);
    }
  };

  const clearDraft = () => {
    try {
      window.localStorage.removeItem(INVOICE_DRAFT_STORAGE_KEY);
    } catch {
      // Unavailable storage should not prevent starting over in memory.
    }
    const freshDraft = initialDraft();
    const resetDraft = {
      ...freshDraft,
      dueDate: dueDateForPaymentTerms(freshDraft.issueDate, defaultPaymentTermsDays),
    };
    initialDraftRef.current = freshDraft;
    setDraft(resetDraft);
    setTemplate('classic');
    setDocumentLanguage(uiLanguage);
    setDocumentLanguagePinned(false);
    setSavedClientId('');
    setInvoiceOptions({ ...DEFAULT_INVOICE_EDITOR_OPTIONS });
    setPaymentTermsDays(defaultPaymentTermsDays);
    setPaymentRequestKind('none');
    setPaymentRequestAmount('');
    setPaymentRequestError(null);
    setErrors({});
    setGenerationError(null);
    setWasRestored(false);
    nextLineId.current = 2;
  };

  const setEditorUrl = (nextMode: 'invoice' | 'estimate', nextEstimateId?: string) => {
    const query = new URLSearchParams();
    if (nextMode === 'estimate') {
      query.set('mode', 'estimate');
      if (nextEstimateId) query.set('estimateId', nextEstimateId);
    }
    const nextUrl = query.toString() ? `/invoice?${query.toString()}` : '/invoice';
    window.history.replaceState(null, '', nextUrl);
  };

  const chooseEditorMode = (nextMode: 'invoice' | 'estimate') => {
    if (nextMode === editorMode) return;
    editorModeRef.current = nextMode;
    setEditorMode(nextMode);
    setEstimateId(null);
    pendingEstimateCreateRef.current = null;
    setEstimateStatus(null);
    setEstimateLoadState(nextMode === 'estimate' ? 'ready' : 'idle');
    setEstimateMessage(nextMode === 'estimate' ? t.estimatePrivate : null);
    if (nextMode === 'estimate') {
      setInvoiceOptions({ ...DEFAULT_INVOICE_EDITOR_OPTIONS });
      setPaymentRequestKind('none');
      setPaymentRequestAmount('');
    }
    const nextNumber =
      (nextMode === 'estimate' ? nextEstimateNumber : nextInvoiceNumber) ??
      (nextMode === 'estimate' ? DEFAULT_ESTIMATE_NUMBER : null);
    if (nextNumber) {
      setDraft((current) => ({ ...current, invoiceNumber: nextNumber }));
    } else {
      void apiFetch('/api/invoice-defaults', { schema: invoiceDefaultsResponseSchema })
        .then((response) => {
          setNextInvoiceNumber(response.nextNumber);
          setNextEstimateNumber(response.nextEstimateNumber);
          setDraft((current) => ({
            ...current,
            invoiceNumber:
              nextMode === 'estimate' ? response.nextEstimateNumber : response.nextNumber,
          }));
        })
        .catch(() => {
          toast.error(t.nextNumberFailed);
        });
    }
    setEditorUrl(nextMode);
  };

  const revealMoreOptionsErrors = (nextErrors: InvoiceValidationErrors) => {
    if (MORE_OPTIONS_ERROR_KEYS.some((key) => nextErrors[key])) toggleMoreOptions(true);
  };

  const validateBeforeDownload = () => {
    const missingErrors = downloadErrors(validateInvoice(draft, effectiveOptions), editorMode);
    const nextErrors: InvoiceValidationErrors = { ...missingErrors };
    let exampleCount = 0;
    let examplesUsed = 0;
    draft.lineItems.forEach((item, index) => {
      const key = `lineItems.${index}.rate`;
      if (!isExamplePrice(item) || nextErrors[key]) return;
      if (editorMode === 'invoice') {
        // E12: the invoice PDF uses the example price as shown (the preview already shows it).
        examplesUsed += 1;
      } else {
        // Estimates still ask for the sample price to be confirmed (typed or kept).
        nextErrors[key] = t.examplePriceError;
        exampleCount += 1;
      }
    });
    setExamplePriceBlocked(
      exampleCount > 0 && Object.keys(missingErrors).every((key) => !missingErrors[key]),
    );
    setErrors(nextErrors);
    setGenerationError(null);
    revealMoreOptionsErrors(nextErrors);
    const valid = Object.keys(nextErrors).length === 0;
    setMissingInfoShown(!valid);
    if (valid && editorMode === 'invoice' && !downloadDefaultsTracked.current) {
      const defaults = [
        draft.clientName.trim() ? null : 'client',
        examplesUsed > 0 ? 'example_price' : null,
      ].filter(Boolean);
      if (defaults.length > 0) {
        downloadDefaultsTracked.current = true;
        void trackProductEvent('download_with_defaults', {
          dedupeHint: 'download-with-defaults',
          metadata: { reason: defaults.join(','), surface: downloadSourceRef.current },
        });
      }
    }
    if (!valid) {
      // Jump to the first field that needs attention (effect below) and count the block once.
      setFocusErrorTick((tick) => tick + 1);
      if (editorMode === 'invoice' && !downloadBlockedTracked.current) {
        downloadBlockedTracked.current = true;
        void trackProductEvent('download_blocked', {
          dedupeHint: 'download-blocked',
          metadata: {
            reason: [
              Object.keys(missingErrors).some((key) => missingErrors[key])
                ? missingInfoReason(missingErrors)
                : null,
              exampleCount > 0 ? 'example_price' : null,
            ]
              .filter(Boolean)
              .join(','),
            surface: downloadSourceRef.current,
          },
        });
      }
    }
    return valid;
  };

  const validateBeforeSend = () => {
    const nextErrors = validateInvoice(draft, invoiceOptions);
    setErrors(nextErrors);
    setGenerationError(null);
    revealMoreOptionsErrors(nextErrors);
    let requestValid = true;
    if (paymentRequestKind !== 'none') {
      const amountCents = parseMoneyToCents(paymentRequestAmount);
      if (amountCents === null || amountCents < 100) {
        setPaymentRequestError(t.requestMin(invoiceOptions.currency));
        requestValid = false;
      } else if (amountCents > totals.totalCents) {
        setPaymentRequestError(t.requestTooHigh);
        requestValid = false;
      } else {
        setPaymentRequestError(null);
      }
    } else {
      setPaymentRequestError(null);
    }
    return Object.keys(nextErrors).length === 0 && requestValid;
  };

  const validateBeforeEstimateSave = () => {
    const nextErrors = validateInvoice(draft);
    if (!/^\S+@\S+\.\S+$/.test(draft.clientContact.trim())) {
      nextErrors.clientContact = t.estimateEmailRequired;
    }
    setErrors(nextErrors);
    revealMoreOptionsErrors(nextErrors);
    setGenerationError(null);
    return Object.keys(nextErrors).length === 0;
  };

  const saveEstimateDraft = async () => {
    if (estimateStatus && estimateStatus !== 'draft') {
      toast.error(t.onlyDraftsEditable);
      return;
    }
    if (!validateBeforeEstimateSave()) return;
    setEstimateSaveBusy(true);
    try {
      const body = {
        draft,
        template,
        clientEmail: draft.clientContact.trim(),
        savedClientId: savedClientId || null,
        language: documentLanguage,
        depositCents: null,
        attachmentDraftId: activePro ? attachmentDraftId : null,
      };
      const payload = JSON.stringify(body);
      if (!estimateId && pendingEstimateCreateRef.current?.payload !== payload) {
        pendingEstimateCreateRef.current = { key: crypto.randomUUID(), payload };
      }
      const requestKey = estimateId ? null : pendingEstimateCreateRef.current?.key;
      await runEstimateDraftSave(
        () =>
          apiFetch(
            estimateId ? `/api/estimates/${encodeURIComponent(estimateId)}` : '/api/estimates',
            {
              method: estimateId ? 'PATCH' : 'POST',
              body: payload,
              ...(requestKey ? { headers: { 'Idempotency-Key': requestKey } } : {}),
              schema: estimateMutationResponseSchema,
            },
          ),
        t.estimateSaveFailed,
        (response) => {
          pendingEstimateCreateRef.current = null;
          setEstimateId(response.item.id);
          setEstimateStatus(response.item.status);
          setEstimateLoadState('ready');
          setEstimateMessage(t.estimateSaved(response.item.estimateNumber));
          setEditorUrl('estimate', response.item.id);
          toast.success(t.estimateSavedToast);
        },
        (message, error) => {
          const cause = error instanceof Error ? error.cause : undefined;
          if (cause && typeof cause === 'object' && 'errors' in cause && cause.errors) {
            const serverErrors = cause.errors as Record<string, string>;
            setErrors({
              ...serverErrors,
              ...(serverErrors.clientEmail ? { clientContact: serverErrors.clientEmail } : {}),
            });
          }
          setEstimateMessage(message);
          toast.error(message);
        },
      );
    } finally {
      setEstimateSaveBusy(false);
    }
  };

  const paymentRequest: PaymentRequest | null =
    paymentRequestKind === 'none'
      ? null
      : {
          kind: paymentRequestKind,
          amountCents: parseMoneyToCents(paymentRequestAmount) ?? 0,
        };

  const selectedTradeOption = selectedTrade ? tradeStarterOption(selectedTrade) : undefined;
  const translationOn = Boolean(translationStatus?.available && translationOffer);
  const languageNoteBlock = (
    <div className={styles.translateBox}>
      <output className={styles.languageNote}>{t.languageKeptNote}</output>
      {translationOn && !translationReview && translationStatus ? (
        translationStatus.remaining > 0 ? (
          <div className={styles.translateActions}>
            <button
              type="button"
              className={styles.translateButton}
              onClick={() => void requestTranslation()}
              disabled={translating}
            >
              {translating
                ? t.translating
                : t.translateButton(t.translateLanguage[translationOffer?.to ?? 'en'])}
            </button>
            <small>{t.translateFree(translationStatus.remaining, translationStatus.limit)}</small>
          </div>
        ) : (
          <p className={styles.languageNote}>{t.translateLimit(translationStatus.limit)}</p>
        )
      ) : null}
      {translationError ? (
        <p className={styles.error} role="alert">
          {translationError}
        </p>
      ) : null}
      {translationReview ? (
        <div className={styles.translateReview}>
          <p className={styles.translateReviewTitle}>{t.translateReviewTitle}</p>
          {translationReview.map((row, index) => (
            <div className={styles.field} key={row.id}>
              <label htmlFor={`${row.id}-translation`}>{t.translateLineLabel(index + 1)}</label>
              <input
                id={`${row.id}-translation`}
                value={row.translated}
                onChange={(event) => {
                  const value = event.target.value;
                  setTranslationReview((current) =>
                    current
                      ? current.map((entry) =>
                          entry.id === row.id ? { ...entry, translated: value } : entry,
                        )
                      : current,
                  );
                }}
              />
              <p className={styles.fieldHelp}>{t.translateOriginal(row.original)}</p>
            </div>
          ))}
          <div className={styles.translateActions}>
            <button type="button" className={styles.translateButton} onClick={applyTranslation}>
              {t.translateApply}
            </button>
            <button
              type="button"
              className={styles.translateCancel}
              onClick={() => setTranslationReview(null)}
            >
              {t.translateCancel}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
  const missingInfoMessage = missingInfoShown
    ? examplePriceBlocked
      ? t.examplePriceMessage
      : describeMissingInfo(errors, t)
    : null;
  // Live checklist for the phone Download bar and the hint above Download (no errors shown yet).
  const liveErrors = useMemo(
    () => downloadErrors(validateInvoice(draft, effectiveOptions), editorMode),
    [draft, effectiveOptions, editorMode],
  );
  // E12: gentle, non-blocking notes under Download when a default will be used.
  const clientNameTipShown = editorMode === 'invoice' && !draft.clientName.trim();
  const exampleNoteShown =
    editorMode === 'invoice' && draft.lineItems.some((item) => isExamplePrice(item));
  const liveMissingList = missingInfoList(liveErrors, t);

  return (
    <div className={`${styles.page} ${compactStart ? styles.campaignCompact : ''}`}>
      <section
        ref={formPanelRef}
        className={styles.formPanel}
        aria-labelledby="invoice-details-heading"
        onFocus={(event) => {
          const field = event.target;
          if (
            field instanceof HTMLTextAreaElement ||
            field instanceof HTMLSelectElement ||
            (field instanceof HTMLInputElement &&
              !['button', 'checkbox', 'radio', 'file', 'submit'].includes(field.type))
          ) {
            setFormFieldFocused(true);
          }
        }}
        onBlur={() => setFormFieldFocused(false)}
      >
        <UiLanguageSwitch
          variant="compact"
          className={styles.uiLanguageSwitch}
          onChange={changeDocumentLanguage}
        />
        {/* Form first (Nov 20, 2026): the client, job and price fields open the form on a phone;
            the trade starter, document type and explanations follow them. */}
        {uiLanguage === 'es' ? (
          <div className={styles.topLanguage}>
            <DocumentLanguageToggle
              className={styles.documentLanguage}
              value={documentLanguage}
              onChange={pinDocumentLanguage}
              label={t.languageTopLabel}
            />
            {languageKeptNote ? languageNoteBlock : null}
          </div>
        ) : null}
        {selectedTradeOption && !tradePickerOpen ? (
          <div className={styles.tradeChosen}>
            <span>{t.tradeChosen(selectedTradeOption[uiLanguage])}</span>
            <button type="button" onClick={() => setTradePickerOpen(true)}>
              {t.changeTrade}
            </button>
          </div>
        ) : null}

        {editorMode === 'estimate' && estimateLoadState === 'error' ? (
          <p className={styles.generationError} role="alert">
            {t.estimateLoadErrorNote}
          </p>
        ) : null}

        <div className={`${styles.section} ${styles.firstSection}`}>
          <h3>{t.billTo}</h3>
          <div className={styles.field}>
            <label htmlFor="clientName">
              {t.clientName}{' '}
              {editorMode === 'invoice' ? null : (
                <span className={styles.requiredMark}>({t.requiredMark})</span>
              )}
            </label>
            <input
              id="clientName"
              value={draft.clientName}
              onChange={(event) => updateDraft('clientName', event.target.value)}
              aria-invalid={Boolean(errors.clientName)}
              aria-describedby="clientName-error"
              placeholder={t.clientNamePlaceholder}
            />
            <FieldError id="clientName-error" message={errors.clientName} />
          </div>
        </div>

        <div className={styles.section}>
          <h3>{t.lineItems}</h3>
          {activePro && savedServiceLoadState === 'unavailable' ? (
            <output className={styles.serviceStatus}>{t.servicesUnavailable}</output>
          ) : null}
          <div className={styles.lineHeader} aria-hidden="true">
            <span>
              {t.description} <span className={styles.requiredMark}>({t.requiredMark})</span>
            </span>
            <span>{t.quantity}</span>
            <span>
              {t.price} <span className={styles.requiredMark}>({t.requiredMark})</span>
            </span>
            <span />
          </div>
          {draft.lineItems.map((item, index) => (
            <div className={styles.lineRow} key={item.id}>
              <div className={styles.field}>
                <label className={styles.lineFieldLabel} htmlFor={`${item.id}-description`}>
                  {t.itemDescription(index + 1)}{' '}
                  <span className={styles.requiredMark}>({t.requiredMark})</span>
                </label>
                <input
                  id={`${item.id}-description`}
                  value={item.description}
                  onChange={(event) => updateLine(item.id, 'description', event.target.value)}
                  aria-invalid={Boolean(errors[`lineItems.${index}.description`])}
                  aria-describedby={`${item.id}-description-error`}
                  placeholder={t.descriptionPlaceholder}
                />
                <FieldError
                  id={`${item.id}-description-error`}
                  message={errors[`lineItems.${index}.description`]}
                />
                {activePro && proToolsAvailable && savedServiceLoadState === 'ready' ? (
                  <div className={styles.serviceTools}>
                    {savedServices.length > 0 ? (
                      <select
                        aria-label={t.applySavedServiceTo(index + 1)}
                        defaultValue=""
                        onChange={(event) => applySavedService(item.id, event.target.value)}
                      >
                        <option value="">{t.applySavedService}</option>
                        {savedServices.map((service) => (
                          <option value={service.id} key={service.id}>
                            {service.name} ·{' '}
                            {formatInvoiceMoney(service.rateCents, invoiceOptions.currency)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className={styles.serviceEmptyState}>{t.noSavedServices}</p>
                    )}
                    {savingServiceLineId === item.id ? (
                      <div className={styles.saveServiceForm}>
                        <label className="sr-only" htmlFor={`${item.id}-service-name`}>
                          {t.savedServiceName}
                        </label>
                        <input
                          id={`${item.id}-service-name`}
                          value={serviceName}
                          onChange={(event) => setServiceName(event.target.value)}
                          placeholder={t.serviceNamePlaceholder}
                        />
                        <button type="button" onClick={() => void saveLineAsService(item)}>
                          <Save aria-hidden="true" />
                          {t.save}
                        </button>
                        <button type="button" onClick={() => setSavingServiceLineId(null)}>
                          {t.cancel}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className={styles.saveServiceButton}
                        onClick={() => startSaveService(item)}
                      >
                        <Save aria-hidden="true" /> {t.saveAsService}
                      </button>
                    )}
                    {savingServiceLineId === item.id && serviceError ? (
                      <span className={styles.error} role="alert">
                        {serviceError}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
              <div className={styles.field}>
                <label className={styles.lineFieldLabel} htmlFor={`${item.id}-quantity`}>
                  {t.itemQuantity(index + 1)}
                </label>
                <input
                  id={`${item.id}-quantity`}
                  inputMode="decimal"
                  value={item.quantity}
                  onChange={(event) => updateLine(item.id, 'quantity', event.target.value)}
                  aria-invalid={Boolean(errors[`lineItems.${index}.quantity`])}
                  aria-describedby={`${item.id}-quantity-error`}
                />
                <FieldError
                  id={`${item.id}-quantity-error`}
                  message={errors[`lineItems.${index}.quantity`]}
                />
              </div>
              <div className={styles.field}>
                <label className={styles.lineFieldLabel} htmlFor={`${item.id}-rate`}>
                  {t.itemPrice(index + 1, invoiceOptions.currency)}{' '}
                  <span className={styles.requiredMark}>({t.requiredMark})</span>
                </label>
                <input
                  id={`${item.id}-rate`}
                  inputMode="decimal"
                  value={item.rate}
                  onChange={(event) => updateLine(item.id, 'rate', event.target.value)}
                  aria-invalid={Boolean(errors[`lineItems.${index}.rate`])}
                  aria-describedby={`${item.id}-rate-error`}
                  placeholder={t.pricePlaceholder}
                />
                <FieldError
                  id={`${item.id}-rate-error`}
                  message={errors[`lineItems.${index}.rate`]}
                />
                {isExamplePrice(item) ? (
                  <p className={styles.examplePrice}>
                    {errors[`lineItems.${index}.rate`] === t.examplePriceError ? null : (
                      <span>{t.examplePriceLabel}</span>
                    )}
                    <button type="button" onClick={() => keepExamplePrice(item.id)}>
                      {t.examplePriceKeep}
                    </button>
                  </p>
                ) : null}
              </div>
              <button
                className={styles.remove}
                type="button"
                onClick={() => removeLine(item.id)}
                aria-label={t.removeItemAria(index + 1)}
              >
                <Trash2 aria-hidden="true" className="size-4" />
                <span className={styles.removeLabel}>{t.removeItem}</span>
              </button>
            </div>
          ))}
          <FieldError id="line-items-error" message={errors.lineItems} />
          {languageKeptNote && uiLanguage !== 'es' ? languageNoteBlock : null}
          <button type="button" className={styles.addLine} onClick={addLine}>
            <Plus aria-hidden="true" className="mr-1 inline size-4" />
            {t.addLine}
          </button>
        </div>

        {!selectedTradeOption || tradePickerOpen ? (
          <div className={`${styles.section} ${styles.tradeSection}`}>
            <div className={`${styles.field} ${styles.tradeStarter}`}>
              <fieldset className={styles.tradeButtons}>
                <legend className={styles.tradeLabel}>{t.tradeStarterLabel}</legend>
                {TRADE_STARTER_OPTIONS.slice(0, TOP_TRADE_COUNT).map((option) => (
                  <button
                    type="button"
                    key={option.slug}
                    className={styles.tradeButton}
                    aria-pressed={selectedTrade === option.slug}
                    onClick={() => void applyTradeStarter(option.slug)}
                  >
                    {option[uiLanguage]}
                  </button>
                ))}
              </fieldset>
              <label className="sr-only" htmlFor="trade-starter">
                {t.moreTrades}
              </label>
              <select
                id="trade-starter"
                className={styles.moreTrades}
                value=""
                onChange={(event) => void applyTradeStarter(event.target.value)}
                aria-describedby="trade-starter-hint"
              >
                <option value="">{t.moreTrades}</option>
                {TRADE_STARTER_OPTIONS.slice(TOP_TRADE_COUNT).map((option) => (
                  <option value={option.slug} key={option.slug}>
                    {option[uiLanguage]}
                  </option>
                ))}
              </select>
              <p id="trade-starter-hint" className={styles.fieldHelp}>
                {t.tradeStarterHint}
              </p>
            </div>
          </div>
        ) : null}

        <div className={styles.toolbar}>
          <fieldset className={styles.modeSwitch}>
            <legend className="sr-only">{t.documentType}</legend>
            <button
              type="button"
              className={editorMode === 'invoice' ? styles.modeButtonActive : styles.modeButton}
              aria-pressed={editorMode === 'invoice'}
              onClick={() => chooseEditorMode('invoice')}
            >
              {t.modeInvoice}
            </button>
            <button
              type="button"
              className={editorMode === 'estimate' ? styles.modeButtonActive : styles.modeButton}
              aria-pressed={editorMode === 'estimate'}
              onClick={() => chooseEditorMode('estimate')}
            >
              {t.modeEstimate}
            </button>
          </fieldset>
        </div>
        <div className={styles.panelHeader}>
          <div>
            <h2 id="invoice-details-heading">
              {editorMode === 'estimate' ? t.estimateDetails : t.invoiceDetails}
            </h2>
            <p>{editorMode === 'estimate' ? t.estimateSubtitle : t.invoiceSubtitle}</p>
            {editorMode === 'invoice' ? (
              <HowToLink guide="free-invoice" label={t.howTo} className={styles.howTo} />
            ) : null}
          </div>
          <output className={styles.statusArea} aria-live="polite">
            <span
              className={
                estimateLoadState === 'error'
                  ? styles.error
                  : wasRestored || estimateMessage
                    ? styles.restoredStatus
                    : styles.checkingStatus
              }
            >
              {estimateMessage
                ? estimateMessage
                : duplicateMessage
                  ? duplicateMessage
                  : !hasHydrated
                    ? t.checkingDraft
                    : wasRestored
                      ? t.draftRestored
                      : t.noSignup}
            </span>
            {wasRestored && editorMode === 'invoice' ? (
              <button type="button" className={styles.clearDraft} onClick={clearDraft}>
                {t.clearDraft}
              </button>
            ) : null}
          </output>
        </div>

        <div className={styles.section}>
          <h3>{t.yourBusiness}</h3>
          <div className={styles.field}>
            <label htmlFor="businessName">{t.businessName}</label>
            <input
              id="businessName"
              value={draft.businessName}
              onChange={(event) => updateDraft('businessName', event.target.value)}
              aria-invalid={Boolean(errors.businessName)}
              aria-describedby="businessName-error"
              autoComplete="organization"
              placeholder={t.businessNamePlaceholder}
            />
            <FieldError id="businessName-error" message={errors.businessName} />
          </div>
        </div>

        <div className={styles.section}>
          <h3>{t.paymentInfo}</h3>
          <div className={styles.field}>
            <div className={styles.quickFill}>
              <span className={styles.quickFillLabel} id="payment-quick-fill-label">
                {t.howClientPays}
              </span>
              <div className={styles.quickFillOptions}>
                {paymentInstructionMethods.map((method) => (
                  <button
                    type="button"
                    className={styles.quickFillButton}
                    key={method.id}
                    aria-pressed={draft.notes === paymentInstructionText(method.id)}
                    onClick={() => applyPaymentInstructions(method.id)}
                  >
                    {method.label}
                  </button>
                ))}
              </div>
            </div>
            <label htmlFor="notes">
              {t.notesLabel}{' '}
              <span className="font-normal text-muted-foreground">{ui.common.optional}</span>
            </label>
            <textarea
              id="notes"
              value={draft.notes}
              onChange={(event) => updateDraft('notes', event.target.value)}
              aria-describedby="payment-instructions-help"
              placeholder={t.notesPlaceholder}
              rows={3}
            />
            <p id="payment-instructions-help" className={styles.fieldHelp}>
              {t.notesHelp}
            </p>
          </div>
        </div>

        {activePro ? (
          <div className={styles.section}>
            <h3>
              {t.jobAttachments}
              {/* Photos are a Pro feature; label it so Pro screens aren't mistaken for free. */}
              <span className={styles.proBadge}>{t.proBadge}</span>
            </h3>
            <JobAttachmentsManager target={attachmentTarget} language={uiLanguage} />
          </div>
        ) : null}

        <div className={styles.moreOptions}>
          <button
            type="button"
            className={styles.moreOptionsToggle}
            aria-expanded={moreOptionsOpen}
            aria-controls="invoice-more-options"
            onClick={() => toggleMoreOptions(!moreOptionsOpen)}
          >
            <span>{t.moreOptions}</span>
            <small>{t.moreOptionsHint}</small>
            <ChevronDown
              aria-hidden="true"
              className={`${styles.moreOptionsChevron} ${moreOptionsOpen ? styles.moreOptionsChevronOpen : ''}`}
            />
          </button>
          <div id="invoice-more-options" hidden={!moreOptionsOpen}>
            <div className={styles.section}>
              <h3>{t.contactDetails}</h3>
              <div className={styles.grid}>
                <div className={styles.field}>
                  <label htmlFor="businessContact">{t.emailOrPhone}</label>
                  <input
                    id="businessContact"
                    value={draft.businessContact}
                    onChange={(event) => updateDraft('businessContact', event.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="businessAddress">{t.address}</label>
                  <textarea
                    id="businessAddress"
                    value={draft.businessAddress}
                    onChange={(event) => updateDraft('businessAddress', event.target.value)}
                    placeholder={t.addressPlaceholder}
                    rows={2}
                  />
                </div>
              </div>
            </div>

            <div className={styles.section}>
              <h3>{t.clientDetails}</h3>
              <div className={styles.grid}>
                {activePro ? (
                  <div className={`${styles.field} ${styles.fieldWide}`}>
                    <SavedClientPicker
                      id="invoice-saved-client"
                      clientName={draft.clientName}
                      selectedClientId={savedClientId}
                      onSelect={selectSavedClient}
                      enabled={activePro}
                    />
                  </div>
                ) : null}
                <div className={styles.field}>
                  <label htmlFor="clientContact">{t.clientContact}</label>
                  <input
                    id="clientContact"
                    value={draft.clientContact}
                    onChange={(event) => updateDraft('clientContact', event.target.value)}
                    placeholder="client@example.com"
                    aria-invalid={Boolean(errors.clientContact)}
                    aria-describedby="clientContact-error"
                  />
                  <FieldError id="clientContact-error" message={errors.clientContact} />
                  {editorMode === 'estimate' ? (
                    <p className={styles.fieldHelp}>{t.estimateEmailHelp}</p>
                  ) : null}
                </div>
                <div className={styles.field}>
                  <label htmlFor="clientAddress">{t.clientAddress}</label>
                  <textarea
                    id="clientAddress"
                    value={draft.clientAddress}
                    onChange={(event) => updateDraft('clientAddress', event.target.value)}
                    placeholder={t.addressPlaceholder}
                    rows={2}
                  />
                </div>
              </div>
              {!activePro && proStatusKnown && editorMode === 'invoice' ? (
                <p className={styles.proHint}>
                  <Lock aria-hidden="true" />
                  <span>
                    {t.savedClientsPro} <Link href="/pro">PaidQuick Pro</Link>.
                  </span>
                </p>
              ) : null}
            </div>

            <div className={styles.section}>
              <h3>{editorMode === 'estimate' ? t.estimateSetup : t.invoiceSetup}</h3>
              <DocumentLanguageToggle
                className={styles.documentLanguage}
                value={documentLanguage}
                onChange={pinDocumentLanguage}
                label={editorMode === 'estimate' ? t.estimateLanguage : t.invoiceLanguage}
              />
              <div className={styles.grid}>
                <div className={styles.field}>
                  <label htmlFor="invoiceNumber">
                    {editorMode === 'estimate' ? t.estimateNumber : t.invoiceNumber}
                  </label>
                  <input
                    id="invoiceNumber"
                    value={draft.invoiceNumber}
                    onChange={(event) => updateDraft('invoiceNumber', event.target.value)}
                    aria-invalid={Boolean(errors.invoiceNumber)}
                    aria-describedby="invoiceNumber-error"
                  />
                  <FieldError id="invoiceNumber-error" message={errors.invoiceNumber} />
                </div>
                <div className={styles.field}>
                  <label htmlFor="taxRate">{t.taxRate}</label>
                  <input
                    id="taxRate"
                    inputMode="decimal"
                    value={draft.taxRate}
                    onChange={(event) => updateDraft('taxRate', event.target.value)}
                    aria-invalid={Boolean(errors.taxRate)}
                    aria-describedby="taxRate-error"
                    placeholder="0"
                  />
                  <FieldError id="taxRate-error" message={errors.taxRate} />
                </div>
                <div className={styles.field}>
                  <label htmlFor="currency">{t.currency}</label>
                  <select
                    id="currency"
                    value={invoiceOptions.currency}
                    disabled={editorMode === 'estimate'}
                    onChange={(event) =>
                      updateInvoiceOption(
                        'currency',
                        event.target.value as InvoiceEditorOptions['currency'],
                      )
                    }
                    aria-invalid={Boolean(errors.currency)}
                    aria-describedby="currency-help currency-error"
                  >
                    {SUPPORTED_CURRENCIES.map((currency) => (
                      <option value={currency} key={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                  <p id="currency-help" className={styles.fieldHelp}>
                    {editorMode === 'estimate' ? t.currencyHelpEstimate : t.currencyHelp}
                  </p>
                  <FieldError id="currency-error" message={errors.currency} />
                </div>
                <div className={styles.field}>
                  <label htmlFor="discount">{t.discount(invoiceOptions.currency)}</label>
                  <input
                    id="discount"
                    inputMode="decimal"
                    value={invoiceOptions.discount}
                    disabled={editorMode === 'estimate'}
                    onChange={(event) => updateInvoiceOption('discount', event.target.value)}
                    aria-invalid={Boolean(errors.discount)}
                    aria-describedby="discount-help discount-error"
                    placeholder="0.00"
                  />
                  <p id="discount-help" className={styles.fieldHelp}>
                    {editorMode === 'estimate' ? t.discountHelpEstimate : t.discountHelp}
                  </p>
                  <FieldError id="discount-error" message={errors.discount} />
                </div>
                <div className={styles.field}>
                  <label htmlFor="issueDate">{t.issueDate}</label>
                  <input
                    id="issueDate"
                    type="date"
                    value={draft.issueDate}
                    onChange={(event) => updateIssueDate(event.target.value)}
                    aria-invalid={Boolean(errors.issueDate)}
                    aria-describedby="issueDate-error"
                  />
                  <FieldError id="issueDate-error" message={errors.issueDate} />
                </div>
                <div className={styles.field}>
                  <label htmlFor="payment-terms">{t.paymentTerms}</label>
                  <select
                    id="payment-terms"
                    value={paymentTermsDays}
                    onChange={(event) => updatePaymentTerms(event.target.value)}
                    aria-describedby="payment-terms-help"
                  >
                    {INVOICE_TERM_OPTIONS.map((option) => (
                      <option value={option.days} key={option.days}>
                        {termsLabel(option.label, uiLanguage)}
                      </option>
                    ))}
                    {!INVOICE_TERM_OPTIONS.some((option) => option.days === paymentTermsDays) ? (
                      <option value={paymentTermsDays}>
                        {termsLabel(invoicePaymentTermsLabel(paymentTermsDays), uiLanguage)}
                      </option>
                    ) : null}
                  </select>
                  <p id="payment-terms-help" className={styles.fieldHelp}>
                    {t.termsHelp(
                      termsLabel(invoicePaymentTermsLabel(paymentTermsDays), uiLanguage),
                    )}
                  </p>
                </div>
                <div className={styles.field}>
                  <label htmlFor="dueDate">{t.dueDate}</label>
                  <input
                    id="dueDate"
                    type="date"
                    value={draft.dueDate}
                    onChange={(event) => updateDueDate(event.target.value)}
                    aria-invalid={Boolean(errors.dueDate)}
                    aria-describedby="dueDate-error"
                  />
                  <FieldError id="dueDate-error" message={errors.dueDate} />
                </div>
              </div>
            </div>

            <div className={styles.section}>
              <h3>{t.template}</h3>
              <div className={styles.templateGrid} role="radiogroup" aria-label={t.templateGroup}>
                {INVOICE_TEMPLATES.map((option) => {
                  const locked = !activePro && option.proOnly;
                  return (
                    <label
                      className={`${styles.templateOption} ${locked ? styles.templateOptionLocked : ''}`}
                      key={option.id}
                    >
                      <input
                        type="radio"
                        name="template"
                        value={option.id}
                        checked={effectiveTemplate === option.id}
                        disabled={locked}
                        onChange={() => setTemplate(option.id)}
                      />
                      <strong>
                        {ui.templates[option.id].name}
                        {locked ? (
                          <span className={styles.proBadge}>
                            <Lock aria-hidden="true" /> {t.proBadge}
                          </span>
                        ) : null}
                      </strong>
                      <small>
                        {locked ? t.availableWithPro : ui.templates[option.id].description}
                      </small>
                    </label>
                  );
                })}
              </div>
              {activePro && editorMode === 'invoice' ? (
                <fieldset className={styles.swatchFieldset}>
                  <legend className={styles.fieldHelp}>
                    {t.accentColor}{' '}
                    {invoiceOptions.accentColor
                      ? ''
                      : invoiceBranding?.invoiceAccentColor
                        ? t.brandColor
                        : t.templateDefault}
                  </legend>
                  <div className={styles.swatchRow}>
                    <button
                      type="button"
                      className={styles.swatchReset}
                      aria-pressed={!invoiceOptions.accentColor}
                      onClick={() => updateInvoiceOption('accentColor', null)}
                    >
                      {t.defaultSwatch}
                    </button>
                    {INVOICE_ACCENT_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.value}
                        type="button"
                        className={styles.swatch}
                        style={{ background: swatch.value }}
                        aria-pressed={invoiceOptions.accentColor === swatch.value}
                        aria-label={t.swatchAria(swatchName(swatch.name))}
                        title={swatchName(swatch.name)}
                        onClick={() => updateInvoiceOption('accentColor', swatch.value)}
                      />
                    ))}
                  </div>
                </fieldset>
              ) : null}
            </div>

            {editorMode === 'invoice' ? (
              <div className={styles.section}>
                <h3>{t.logo}</h3>
                {activePro ? (
                  <div className={styles.logoControl}>
                    <div className={styles.field}>
                      <label htmlFor="invoice-logo">{t.addLogo}</label>
                      <input
                        id="invoice-logo"
                        type="file"
                        accept="image/png,image/jpeg"
                        onChange={handleLogoChange}
                        aria-invalid={Boolean(errors.logo)}
                        aria-describedby="invoice-logo-help invoice-logo-error"
                      />
                      <p id="invoice-logo-help" className={styles.fieldHelp}>
                        {t.logoHelp}
                      </p>
                      <FieldError id="invoice-logo-error" message={errors.logo} />
                    </div>
                    {invoiceOptions.logoDataUrl ? (
                      <div className={styles.logoSelected}>
                        <Image
                          src={invoiceOptions.logoDataUrl}
                          alt={t.selectedLogoAlt}
                          width={96}
                          height={48}
                          className={styles.logoThumb}
                          unoptimized
                        />
                        <button
                          type="button"
                          className={styles.removeLogo}
                          onClick={() => updateInvoiceOption('logoDataUrl', null)}
                        >
                          {t.removeLogo}
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className={styles.proHint}>
                    <Lock aria-hidden="true" />
                    <span className="flex-1">
                      {t.logoProPrefix} <Link href="/pro">PaidQuick Pro</Link>
                      {t.logoProSuffix}
                    </span>
                  </p>
                )}
              </div>
            ) : null}

            {editorMode === 'invoice' ? (
              <div className={styles.section}>
                <h3>{t.paymentRequest}</h3>
                {activePro ? (
                  <div className={styles.grid}>
                    <div className={styles.field}>
                      <label htmlFor="payment-request-kind">{t.initialRequest}</label>
                      <select
                        id="payment-request-kind"
                        value={paymentRequestKind}
                        onChange={(event) => {
                          const next = event.target.value as 'none' | 'deposit' | 'partial';
                          setPaymentRequestKind(next);
                          setPaymentRequestError(null);
                        }}
                      >
                        <option value="none">{t.requestNone}</option>
                        <option value="deposit">{t.requestDeposit}</option>
                        <option value="partial">{t.requestPartial}</option>
                      </select>
                    </div>
                    {paymentRequestKind !== 'none' ? (
                      <div className={styles.field}>
                        <label htmlFor="payment-request-amount">
                          {t.amount(invoiceOptions.currency)}
                        </label>
                        <input
                          id="payment-request-amount"
                          inputMode="decimal"
                          value={paymentRequestAmount}
                          onChange={(event) => {
                            setPaymentRequestAmount(event.target.value);
                            setPaymentRequestError(null);
                          }}
                          placeholder="0.00"
                          aria-invalid={Boolean(paymentRequestError)}
                          aria-describedby="payment-request-help payment-request-error"
                        />
                        <p id="payment-request-help" className={styles.fieldHelp}>
                          {t.requestHelp}
                        </p>
                        <FieldError
                          id="payment-request-error"
                          message={paymentRequestError ?? undefined}
                        />
                      </div>
                    ) : null}
                  </div>
                ) : !proStatusKnown ? (
                  <p className={styles.sectionHint} aria-live="polite">
                    {invoiceUsageState === 'loading' ? t.checkingPro : t.proUnavailable}
                  </p>
                ) : (
                  <p className={styles.sectionHint}>
                    {t.depositsPro} <Link href="/pro">{t.seePro}</Link>
                  </p>
                )}
              </div>
            ) : null}
            {!activePro && proStatusKnown ? (
              <div className={styles.section}>
                <h3>{t.jobAttachments}</h3>
                <p className={styles.proHint}>
                  <Lock aria-hidden="true" />
                  <span>
                    {t.jobAttachmentsPro} <Link href="/pro">PaidQuick Pro</Link>.
                  </span>
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <div className={styles.actions}>
          <div className={styles.actionButtons} ref={downloadRowRef}>
            {editorMode === 'estimate' ? (
              <button
                type="button"
                className={styles.estimateSaveButton}
                onClick={() => void saveEstimateDraft()}
                disabled={estimateSaveBusy || estimateLoadState === 'loading'}
              >
                <Save aria-hidden="true" />
                {estimateSaveBusy ? t.savingEstimate : t.saveEstimate}
              </button>
            ) : sessionPending ? (
              <button type="button" className={styles.estimateSaveButton} disabled>
                {t.checkingPdf}
              </button>
            ) : (
              <>
                <PdfDownloadButton
                  type="button"
                  variant="default"
                  size="lg"
                  className={styles.downloadButton}
                  documentSpec={localizeDocumentSpec(
                    result.documentSpec,
                    documentLanguage,
                    editorMode,
                  )}
                  endpoint={pdfEndpoint}
                  fileName={result.fileName}
                  trackInvoiceDownload
                  loadingLabel={t.preparingPdf}
                  downloadedLabel={t.downloaded}
                  beforeDownload={validateBeforeDownload}
                  onSuccess={() => {
                    setDownloadedOnce(true);
                    setDownloadCount((count) => count + 1);
                    markPwaInstallEligible();
                  }}
                  onError={(error) =>
                    setGenerationError(translateUiMessage(error.message, uiLanguage) || t.pdfError)
                  }
                >
                  {t.downloadPdf}
                </PdfDownloadButton>
                {editorMode === 'invoice' ? (
                  <SharePdfButton
                    documentSpec={localizeDocumentSpec(
                      result.documentSpec,
                      documentLanguage,
                      editorMode,
                    )}
                    endpoint={pdfEndpoint}
                    fileName={result.fileName}
                    shareTitle={
                      draft.invoiceNumber.trim()
                        ? `${documentLanguage === 'es' ? 'Factura' : 'Invoice'} ${draft.invoiceNumber.trim()}`
                        : undefined
                    }
                    beforeShare={validateBeforeDownload}
                    onError={(message) => setGenerationError(message)}
                  />
                ) : null}
                {activePro ? (
                  <InvoiceSendDialog
                    draft={draft}
                    template={template}
                    options={invoiceOptions}
                    paymentRequest={paymentRequest}
                    paymentTermsDays={paymentTermsDays}
                    savedClientId={savedClientId || null}
                    language={documentLanguage}
                    onRecipientChange={() => setSavedClientId('')}
                    onValidate={validateBeforeSend}
                    onInvoiceNumberAssigned={(invoiceNumber) =>
                      updateDraft('invoiceNumber', invoiceNumber)
                    }
                    attachmentDraftId={activePro ? attachmentDraftId : null}
                    onInvoiceCreated={setAttachedInvoiceId}
                  />
                ) : hasSignedInUser && proStatusKnown && editorMode === 'invoice' ? (
                  <FreeInvoiceSave
                    draft={pdfDraft}
                    options={effectiveOptions}
                    paymentTermsDays={paymentTermsDays}
                    language={documentLanguage}
                    canSave={freeSaveReady}
                    onBeforeSave={validateBeforeDownload}
                    onSaved={(invoiceNumber) => updateDraft('invoiceNumber', invoiceNumber)}
                  />
                ) : null}
              </>
            )}
          </div>
          {missingInfoMessage ? (
            <p className={styles.missingInfo} role="alert">
              {missingInfoMessage}
            </p>
          ) : null}
          {!missingInfoMessage && liveMissingList && editorMode === 'invoice' ? (
            <p className={styles.readyHint}>{t.readyHint(liveMissingList)}</p>
          ) : null}
          {!missingInfoMessage && !liveMissingList && clientNameTipShown ? (
            <p className={styles.readyHint}>{t.clientNameDefaultTip}</p>
          ) : null}
          {!missingInfoMessage && !liveMissingList && exampleNoteShown ? (
            <p className={styles.readyHint}>{t.examplePriceUsedNote}</p>
          ) : null}
          {liveMissingList && editorMode === 'invoice' ? (
            <p className={styles.samplePdf}>
              <a
                href={`/api/sample-invoice-pdf?lang=${documentLanguage === 'es' ? 'es' : 'en'}`}
                target="_blank"
                rel="noopener"
                aria-describedby="sample-pdf-note"
                onClick={() => {
                  void trackProductEvent('sample_pdf_opened', {
                    dedupeHint: 'sample-pdf-opened',
                    metadata: { surface: 'invoice_form' },
                  });
                }}
              >
                {t.samplePdf}
              </a>
              <span id="sample-pdf-note">{t.samplePdfNote}</span>
            </p>
          ) : null}
          {editorMode === 'invoice' && !sessionPending && !hasSignedInUser ? (
            <FreeInvoiceEmailOptIn
              documentSpec={localizeDocumentSpec(result.documentSpec, documentLanguage, editorMode)}
              fileName={result.fileName}
              downloadCount={downloadCount}
            />
          ) : null}
          {editorMode === 'invoice' && !sessionPending ? (
            <p className={styles.planNote}>{activePro ? t.planPro : t.planFree}</p>
          ) : null}
          {editorMode === 'invoice' && downloadedOnce && inAppBrowser ? (
            <p className={styles.planNote}>{t.inAppHint}</p>
          ) : null}
          {editorMode === 'invoice' ? (
            <InvoiceDownloadSignupPrompt
              downloaded={downloadedOnce}
              invoiceNumber={draft.invoiceNumber}
              clientName={draft.clientName}
              amount={
                totals.totalCents > 0
                  ? formatInvoiceMoney(totals.totalCents, invoiceOptions.currency)
                  : undefined
              }
              businessName={draft.businessName}
              businessContact={draft.businessContact}
            />
          ) : null}
          {editorMode === 'invoice' ? (
            <FreeReminderMessages
              documentLanguage={documentLanguage === 'es' ? 'es' : 'en'}
              businessName={draft.businessName}
              clientName={draft.clientName}
              clientEmail={draft.clientContact}
              invoiceNumber={draft.invoiceNumber}
              amount={
                totals.totalCents > 0
                  ? formatInvoiceMoney(totals.totalCents, invoiceOptions.currency)
                  : ''
              }
              dueDate={draft.dueDate}
              isPro={activePro}
            />
          ) : null}
        </div>
        {generationError ? (
          <p className={styles.generationError} role="alert">
            {generationError}
          </p>
        ) : null}
        {stickyBarVisible ? (
          <div className={styles.stickyDownload}>
            <div className={styles.stickyTotal} aria-live="polite">
              <span>{t.stickyTotal}</span>
              <strong>{formatInvoiceMoney(totals.totalCents, invoiceOptions.currency)}</strong>
            </div>
            <button
              type="button"
              className={styles.stickyPreviewButton}
              onClick={() => {
                const reduceMotion = window.matchMedia?.(
                  '(prefers-reduced-motion: reduce)',
                ).matches;
                previewPanelRef.current?.scrollIntoView({
                  block: 'start',
                  behavior: reduceMotion ? 'auto' : 'smooth',
                });
              }}
            >
              <Eye aria-hidden="true" />
              <span className={styles.stickyPreviewText}>{t.stickyPreview}</span>
            </button>
            <button
              type="button"
              className={`${styles.stickyDownloadButton} ${liveMissingList ? styles.stickyDownloadPending : ''}`}
              onClick={() => {
                // Same flow as the real button (validation, guest limits, tracking).
                downloadSourceRef.current = 'sticky';
                downloadRowRef.current?.querySelector<HTMLButtonElement>('button')?.click();
                downloadSourceRef.current = 'main';
              }}
            >
              <Download aria-hidden="true" />
              {t.downloadPdf}
            </button>
          </div>
        ) : null}
      </section>

      <aside
        ref={previewPanelRef}
        className={styles.previewPanel}
        aria-labelledby="preview-heading"
      >
        <span className={styles.previewLabel}>
          {editorMode === 'estimate' ? t.estimatePreview : t.livePreview}
        </span>
        {previewLayout ? (
          <InvoicePaperPreview
            layout={{
              ...previewLayout,
              business: {
                ...previewLayout.business,
                name:
                  draft.businessName.trim() ||
                  (documentLanguage === 'es' ? 'Su negocio' : 'Your business'),
              },
              client: {
                ...previewLayout.client,
                name:
                  draft.clientName.trim() ||
                  (editorMode === 'invoice'
                    ? defaultClientName(documentLanguage)
                    : documentLanguage === 'es'
                      ? 'Su cliente'
                      : 'Your client'),
              },
            }}
            kind={editorMode}
            language={documentLanguage}
            footer={
              editorMode === 'estimate'
                ? documentLanguage === 'es'
                  ? 'Borrador privado de cotización — no es una factura.'
                  : 'Private estimate draft — not an invoice.'
                : (localizeDocumentSpec(result.documentSpec, documentLanguage, editorMode).footer ??
                  '')
            }
          />
        ) : null}
        <h2 id="preview-heading" className="sr-only">
          {editorMode === 'estimate' ? t.estimatePreview : t.invoicePreview}
        </h2>
      </aside>
    </div>
  );
}
