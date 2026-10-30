// @polsia:user-owned — interactive no-signup invoice editor.
'use client';

import { Plus, Save, Trash2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ChangeEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DocumentLanguageSelect } from '@/components/custom/document-language-select';
import { GuestInvoicePdfGate } from '@/components/custom/guest-invoice-pdf-gate';
import { HowToLink } from '@/components/custom/how-to-link';
import { InvoiceSendDialog } from '@/components/custom/invoice-send-dialog';
import { PdfDownloadButton } from '@/components/custom/pdf-download-button';
import { SavedClientPicker } from '@/components/custom/saved-client-picker';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import { localizeDocumentSpec } from '@/lib/business/document-language';
import { runEstimateDraftSave } from '@/lib/business/estimate-draft-flow';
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
  isValidLogoDataUrl,
  MAX_LOGO_BYTES,
  type PaymentInstructionMethod,
  parseInvoiceDraft,
  parseMoneyToCents,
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
import { createInvoiceUsageLookup } from '@/lib/business/invoice-usage-lookup';
import { trackProductEvent } from '@/lib/business/product-events-client';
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
  FREE_INVOICE_LIMIT_MESSAGE,
  INVOICE_USAGE_EMAIL_STORAGE_KEY,
  type InvoiceUsageResponse,
  invoiceUsageLookupSchema,
  invoiceUsageResponseSchema,
} from '@/lib/contracts/invoice-usage';
import type { SavedClientItem } from '@/lib/contracts/saved-client';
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

const templateInfo: { id: InvoiceTemplate; name: string; description: string }[] = [
  { id: 'classic', name: 'Classic', description: 'Traditional and familiar' },
  { id: 'modern', name: 'Modern', description: 'Sender-led and crisp' },
  { id: 'minimal', name: 'Minimal', description: 'Quiet and focused' },
];

const DEFAULT_ESTIMATE_NUMBER = formatInvoiceNumber('EST', 1001);

const paymentInstructionMethods: {
  id: PaymentInstructionMethod;
  label: string;
}[] = [
  { id: 'venmo', label: 'Venmo' },
  { id: 'cash-app', label: 'Cash App' },
  { id: 'zelle', label: 'Zelle' },
];

function FieldError({ message, id }: { message?: string; id: string }) {
  return message ? (
    <p id={id} className={styles.error} role="alert">
      {message}
    </p>
  ) : null;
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

export function InvoiceEditor({ compactStart = false }: InvoiceEditorProps) {
  const { data: session, isPending: sessionPending } = useSession();
  const [draft, setDraft] = useState<InvoiceDraft>(() => initialDraft());
  const [template, setTemplate] = useState<InvoiceTemplate>('classic');
  const [documentLanguage, setDocumentLanguage] = useState<DocumentLanguage>('en');
  const [savedClientId, setSavedClientId] = useState('');
  const [errors, setErrors] = useState<InvoiceValidationErrors>({});
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [wasRestored, setWasRestored] = useState(false);
  const [invoiceBranding, setInvoiceBranding] = useState<InvoiceBrandingPreference | null>(null);
  const [invoiceUsage, setInvoiceUsage] = useState<InvoiceUsageResponse | null>(null);
  const [invoiceUsageRecipient, setInvoiceUsageRecipient] = useState<string | null>(null);
  const [invoiceUsageLookupPending, setInvoiceUsageLookupPending] = useState(false);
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
  const [estimateStatus, setEstimateStatus] = useState<EstimateDetail['status'] | null>(null);
  const [estimateLoadState, setEstimateLoadState] = useState<EstimateLoadState>('idle');
  const [estimateMessage, setEstimateMessage] = useState<string | null>(null);
  const [estimateSaveBusy, setEstimateSaveBusy] = useState(false);
  const pendingEstimateCreateRef = useRef<{ key: string; payload: string } | null>(null);
  const editorModeRef = useRef<'invoice' | 'estimate'>('invoice');
  const [invoiceUsageLookup] = useState(() =>
    createInvoiceUsageLookup((email) =>
      email
        ? apiFetch('/api/invoice-usage', {
            method: 'POST',
            body: JSON.stringify({ email }),
            schema: invoiceUsageResponseSchema,
          })
        : apiFetch('/api/invoice-usage', { schema: invoiceUsageResponseSchema }),
    ),
  );
  const initialDraftRef = useRef<InvoiceDraft>(draft);
  const initialOptionsRef = useRef<InvoiceEditorOptions>({
    ...DEFAULT_INVOICE_EDITOR_OPTIONS,
  });
  const nextLineId = useRef(2);
  const proLoadStarted = useRef(false);
  const invoiceStartedTracked = useRef(false);
  const previewTracked = useRef(false);
  const result = useMemo(
    () =>
      buildInvoiceDocument(draft, template, invoiceBranding, invoiceOptions, {
        paymentTermsDays,
      }),
    [draft, invoiceBranding, invoiceOptions, paymentTermsDays, template],
  );
  const totals = calculateInvoiceTotals(draft, invoiceOptions);
  const proStatusKnown = invoiceUsageState === 'ready';
  const activePro = invoiceUsage?.activePro === true;
  const hasSignedInUser = Boolean(session?.user);
  const showGuestInvoicePdfGate =
    editorMode === 'invoice' &&
    !sessionPending &&
    invoiceUsageState !== 'loading' &&
    !(activePro && session?.user);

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
    let mounted = true;
    let storedEmail: string | null = null;
    if (!hasSignedInUser) {
      try {
        storedEmail = window.localStorage.getItem(INVOICE_USAGE_EMAIL_STORAGE_KEY);
      } catch {
        // The editor can still show the allowance after the recipient enters an email.
      }
    }
    const parsedLookup = storedEmail
      ? invoiceUsageLookupSchema.safeParse({ email: storedEmail })
      : null;
    setInvoiceUsageRecipient(parsedLookup?.success ? parsedLookup.data.email : null);
    if (storedEmail && parsedLookup && !parsedLookup.success) {
      try {
        window.localStorage.removeItem(INVOICE_USAGE_EMAIL_STORAGE_KEY);
      } catch {
        // Invalid stored data is ignored when browser storage cannot be changed.
      }
    }
    setInvoiceUsageState('loading');
    void invoiceUsageLookup
      .load(parsedLookup?.success ? parsedLookup.data.email : null)
      .then((result) => {
        if (mounted) {
          if (result.status === 'success') {
            setInvoiceUsage(result.usage);
            setInvoiceUsageState('ready');
            setInvoiceUsageLookupPending(false);
          } else if (result.status === 'error') {
            setInvoiceUsageState('unavailable');
            setInvoiceUsageLookupPending(false);
          }
        }
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
      invoiceUsageLookup.invalidate();
    };
  }, [hasSignedInUser, invoiceUsageLookup, sessionPending]);

  function updateGuestInvoiceUsage(email: string) {
    if (hasSignedInUser) return;
    const parsed = invoiceUsageLookupSchema.safeParse({ email });
    setInvoiceUsageRecipient(parsed.success ? parsed.data.email : null);
    setInvoiceUsageLookupPending(parsed.success);
    if (parsed.success) {
      try {
        window.localStorage.setItem(INVOICE_USAGE_EMAIL_STORAGE_KEY, parsed.data.email);
      } catch {
        // The current invoice flow still works when browser storage is unavailable.
      }
    } else {
      try {
        window.localStorage.removeItem(INVOICE_USAGE_EMAIL_STORAGE_KEY);
      } catch {
        // The current invoice flow still works when browser storage is unavailable.
      }
    }

    setInvoiceUsage({
      activePro: false,
      limit: 3,
      used: 0,
      remaining: null,
      periodKey: null,
    });
    setInvoiceUsageState('ready');
    void invoiceUsageLookup.load(email).then((result) => {
      if (result.status === 'success') {
        setInvoiceUsage(result.usage);
        setInvoiceUsageState('ready');
        setInvoiceUsageLookupPending(false);
      } else if (result.status === 'error') {
        setInvoiceUsageState('unavailable');
        setInvoiceUsageLookupPending(false);
      }
    });
  }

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
        estimateIdFromUrl
          ? 'Loading your saved estimate draft…'
          : 'Estimate drafts stay private until you choose what to do next.',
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
                ? 'This older invoice was reconstructed into an editable draft.'
                : 'Invoice duplicated into an editable draft.',
            );
            setErrors({});
          }),
        )
        .catch(() => {
          if (mounted)
            setDuplicateMessage(
              'The saved invoice could not be loaded; the free editor is still ready to use.',
            );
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
              ? `Estimate ${response.item.estimateNumber} reopened. Save edits to update this draft.`
              : `Estimate ${response.item.estimateNumber} is ${response.item.status} and cannot be edited here.`,
          );
        })
        .catch((error) => {
          if (!mounted) return;
          setEstimateLoadState('error');
          const cause = error instanceof Error ? error.cause : undefined;
          setEstimateMessage(
            cause && typeof cause === 'object' && 'error' in cause
              ? String(cause.error)
              : 'This estimate could not be loaded. Check your sign-in and Pro access.',
          );
        });
    }
    return () => {
      mounted = false;
    };
  }, [hasHydrated, template, wasRestored]);

  useEffect(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const estimateModeRequested =
        searchParams.get('mode') === 'estimate' || Boolean(searchParams.get('estimateId'));
      const storedDraft = window.localStorage.getItem(INVOICE_DRAFT_STORAGE_KEY);
      if (storedDraft && !estimateModeRequested) {
        const parsed = parseInvoiceDraft(storedDraft);
        if (parsed) {
          setDraft(parsed.draft);
          setTemplate(parsed.template);
          setInvoiceOptions(parsed.options);
          setWasRestored(true);
          const restoredTerms = paymentTermsDaysBetween(
            parsed.draft.issueDate,
            parsed.draft.dueDate,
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
          serializeInvoiceDraft(draft, template, invoiceOptions),
        );
      } else {
        window.localStorage.removeItem(INVOICE_DRAFT_STORAGE_KEY);
      }
    } catch {
      // Quota errors and unavailable storage should not interrupt editing.
    }
  }, [draft, hasHydrated, invoiceOptions, template]);

  useEffect(() => {
    if (!hasHydrated || editorMode !== 'invoice' || previewTracked.current) return;
    previewTracked.current = true;
    void trackProductEvent('preview', { dedupeHint: 'invoice-preview' });
  }, [editorMode, hasHydrated]);

  const markInvoiceStarted = () => {
    if (editorMode !== 'invoice' || invoiceStartedTracked.current) return;
    invoiceStartedTracked.current = true;
    void trackProductEvent('invoice_started', { dedupeHint: 'invoice-editor' });
  };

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
  };

  const paymentInstructionText = (method: PaymentInstructionMethod) =>
    resolvePaymentInstruction(method, draft.invoiceNumber, paymentSettings?.cashApp) ?? '';

  const applyPaymentInstructions = (method: PaymentInstructionMethod) => {
    const instructions = paymentInstructionText(method);
    if (!instructions) return;

    updateDraft('notes', instructions);
    if (method === 'cash-app') {
      toast.success(
        paymentSettings?.cashApp?.trim()
          ? 'Cash App instructions added to notes.'
          : 'Cash App placeholder added. Replace $your-cashtag before sending.',
      );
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
      setErrors((current) => ({ ...current, logo: 'Choose a PNG or JPEG logo.' }));
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setErrors((current) => ({ ...current, logo: 'Choose a logo smaller than 512 KiB.' }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string' || !isValidLogoDataUrl(reader.result)) {
        setErrors((current) => ({ ...current, logo: 'That logo could not be read.' }));
        return;
      }
      updateInvoiceOption('logoDataUrl', reader.result);
    };
    reader.onerror = () => {
      setErrors((current) => ({ ...current, logo: 'That logo could not be read.' }));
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
      setServiceError(parsed.error.issues[0]?.message ?? 'Add a service name and valid rate.');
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
      toast.success('Service saved for future invoices');
    } catch {
      setServiceError('We could not save this service. Check your Pro access and try again.');
      toast.error('Could not save service');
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
    setDocumentLanguage('en');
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
    setEstimateMessage(
      nextMode === 'estimate'
        ? 'Estimate drafts stay private until you choose what to do next.'
        : null,
    );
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
          toast.error('Unable to load the next document number. Try again shortly.');
        });
    }
    setEditorUrl(nextMode);
  };

  const validateBeforeDownload = () => {
    const nextErrors = validateInvoice(draft, invoiceOptions);
    setErrors(nextErrors);
    setGenerationError(null);
    const valid = Object.keys(nextErrors).length === 0;
    return valid;
  };

  const validateBeforeSend = () => {
    const nextErrors = validateInvoice(draft, invoiceOptions);
    setErrors(nextErrors);
    setGenerationError(null);
    let requestValid = true;
    if (paymentRequestKind !== 'none') {
      const amountCents = parseMoneyToCents(paymentRequestAmount);
      if (amountCents === null || amountCents < 100) {
        setPaymentRequestError(`Enter at least 1.00 ${invoiceOptions.currency}.`);
        requestValid = false;
      } else if (amountCents > totals.totalCents) {
        setPaymentRequestError('The requested amount cannot be greater than the invoice total.');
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
      nextErrors.clientContact = 'Enter a client email to save an estimate draft.';
    }
    setErrors(nextErrors);
    setGenerationError(null);
    return Object.keys(nextErrors).length === 0;
  };

  const saveEstimateDraft = async () => {
    if (estimateStatus && estimateStatus !== 'draft') {
      toast.error('Only draft estimates can be edited here.');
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
        'Unable to save this estimate draft. Check your sign-in and Pro access.',
        (response) => {
          pendingEstimateCreateRef.current = null;
          setEstimateId(response.item.id);
          setEstimateStatus(response.item.status);
          setEstimateLoadState('ready');
          setEstimateMessage(
            `Estimate ${response.item.estimateNumber} saved as a private draft. No invoice was created.`,
          );
          setEditorUrl('estimate', response.item.id);
          toast.success('Estimate draft saved');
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

  return (
    <div className={`${styles.page} ${compactStart ? styles.campaignCompact : ''}`}>
      <section className={styles.formPanel} aria-labelledby="invoice-details-heading">
        <div className={styles.panelHeader}>
          <div>
            <fieldset className={styles.modeSwitch}>
              <legend className="sr-only">Document type</legend>
              <button
                type="button"
                className={editorMode === 'invoice' ? styles.modeButtonActive : styles.modeButton}
                aria-pressed={editorMode === 'invoice'}
                onClick={() => chooseEditorMode('invoice')}
              >
                Invoice
              </button>
              <button
                type="button"
                className={editorMode === 'estimate' ? styles.modeButtonActive : styles.modeButton}
                aria-pressed={editorMode === 'estimate'}
                onClick={() => chooseEditorMode('estimate')}
              >
                Estimate draft
              </button>
            </fieldset>
            <h2 id="invoice-details-heading">
              {editorMode === 'estimate' ? 'Estimate draft details' : 'Invoice details'}
            </h2>
            <p>
              {editorMode === 'estimate'
                ? 'Save a private estimate draft to your Pro workspace. It stays separate from hosted invoices.'
                : 'Your draft stays in this browser while you edit. No account is needed to get started.'}
            </p>
            {showGuestInvoicePdfGate ? (
              <p className={styles.freePdfMessage}>
                Free. Just enter your email at the end and we'll send you the PDF.
              </p>
            ) : null}
            {editorMode === 'invoice' ? <HowToLink guide="free-invoice" /> : null}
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
                    ? 'Checking for a saved draft…'
                    : wasRestored
                      ? 'Unfinished invoice restored from this browser.'
                      : 'No signup needed to start'}
            </span>
            {wasRestored && editorMode === 'invoice' ? (
              <button type="button" className={styles.clearDraft} onClick={clearDraft}>
                Clear draft
              </button>
            ) : null}
          </output>
        </div>

        {editorMode === 'estimate' && estimateLoadState === 'error' ? (
          <p className={styles.generationError} role="alert">
            We left the editor available so you can start a new estimate, but the saved draft was
            not loaded.
          </p>
        ) : null}

        <div className={`${styles.section} ${compactStart ? styles.startSection : ''}`}>
          <h3>Your business</h3>
          <div className={styles.grid}>
            <div className={`${styles.field} ${styles.fieldWide}`}>
              <label htmlFor="businessName">Business or full name</label>
              <input
                id="businessName"
                value={draft.businessName}
                onChange={(event) => updateDraft('businessName', event.target.value)}
                aria-invalid={Boolean(errors.businessName)}
                aria-describedby="businessName-error"
                placeholder="North Star Studio"
              />
              <FieldError id="businessName-error" message={errors.businessName} />
            </div>
            <div className={styles.field}>
              <label htmlFor="businessContact">Email or phone</label>
              <input
                id="businessContact"
                value={draft.businessContact}
                onChange={(event) => updateDraft('businessContact', event.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="businessAddress">Address</label>
              <textarea
                id="businessAddress"
                value={draft.businessAddress}
                onChange={(event) => updateDraft('businessAddress', event.target.value)}
                placeholder="City, state, ZIP"
                rows={2}
              />
            </div>
          </div>
        </div>

        <div className={styles.section}>
          <h3>Bill your client</h3>
          <div className={styles.grid}>
            <div className={`${styles.field} ${styles.fieldWide}`}>
              <label htmlFor="clientName">Client or company name</label>
              <SavedClientPicker
                id="invoice-saved-client"
                clientName={draft.clientName}
                selectedClientId={savedClientId}
                onSelect={selectSavedClient}
                enabled={Boolean(session?.user)}
              />
              <input
                id="clientName"
                value={draft.clientName}
                onChange={(event) => updateDraft('clientName', event.target.value)}
                aria-invalid={Boolean(errors.clientName)}
                aria-describedby="clientName-error"
                placeholder="Acme Co."
              />
              <FieldError id="clientName-error" message={errors.clientName} />
            </div>
            <div className={styles.field}>
              <DocumentLanguageSelect
                id="invoice-document-language"
                value={documentLanguage}
                onChange={setDocumentLanguage}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="clientContact">Email or phone</label>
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
                <p className={styles.fieldHelp}>
                  A valid client email is required for a saved draft.
                </p>
              ) : null}
            </div>
            <div className={styles.field}>
              <label htmlFor="clientAddress">Address</label>
              <textarea
                id="clientAddress"
                value={draft.clientAddress}
                onChange={(event) => updateDraft('clientAddress', event.target.value)}
                placeholder="City, state, ZIP"
                rows={2}
              />
            </div>
          </div>
        </div>

        <div className={styles.section}>
          <h3>{editorMode === 'estimate' ? 'Estimate setup' : 'Invoice setup'}</h3>
          <div className={styles.grid}>
            <div className={styles.field}>
              <label htmlFor="invoiceNumber">
                {editorMode === 'estimate' ? 'Estimate number' : 'Invoice number'}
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
              <label htmlFor="taxRate">Tax rate (%)</label>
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
              <label htmlFor="currency">Currency</label>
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
                {editorMode === 'estimate'
                  ? 'Estimate drafts use USD so saved totals match the shared estimate contract.'
                  : 'Changes the display currency; no exchange-rate conversion is applied.'}
              </p>
              <FieldError id="currency-error" message={errors.currency} />
            </div>
            <div className={styles.field}>
              <label htmlFor="discount">Discount ({invoiceOptions.currency})</label>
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
                {editorMode === 'estimate'
                  ? 'Discounts are available when you switch back to invoice mode.'
                  : 'Optional fixed amount deducted before tax.'}
              </p>
              <FieldError id="discount-error" message={errors.discount} />
            </div>
            <div className={styles.field}>
              <label htmlFor="issueDate">Issue date</label>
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
              <label htmlFor="payment-terms">Payment terms</label>
              <select
                id="payment-terms"
                value={paymentTermsDays}
                onChange={(event) => updatePaymentTerms(event.target.value)}
                aria-describedby="payment-terms-help"
              >
                {INVOICE_TERM_OPTIONS.map((option) => (
                  <option value={option.days} key={option.days}>
                    {option.label}
                  </option>
                ))}
                {!INVOICE_TERM_OPTIONS.some((option) => option.days === paymentTermsDays) ? (
                  <option value={paymentTermsDays}>
                    {invoicePaymentTermsLabel(paymentTermsDays)}
                  </option>
                ) : null}
              </select>
              <p id="payment-terms-help" className={styles.fieldHelp}>
                {invoicePaymentTermsLabel(paymentTermsDays)} recalculates the due date from the
                issue date.
              </p>
            </div>
            <div className={styles.field}>
              <label htmlFor="dueDate">Due date</label>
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

        {editorMode === 'invoice' ? (
          <div className={styles.section}>
            <h3>Logo</h3>
            <div className={styles.logoControl}>
              <div className={styles.field}>
                <label htmlFor="invoice-logo">Add a logo (optional)</label>
                <input
                  id="invoice-logo"
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleLogoChange}
                  aria-invalid={Boolean(errors.logo)}
                  aria-describedby="invoice-logo-help invoice-logo-error"
                />
                <p id="invoice-logo-help" className={styles.fieldHelp}>
                  PNG or JPEG, up to 512 KiB. It stays in this browser and is added to the PDF.
                </p>
                <FieldError id="invoice-logo-error" message={errors.logo} />
              </div>
              {invoiceOptions.logoDataUrl ? (
                <div className={styles.logoSelected}>
                  <Image
                    src={invoiceOptions.logoDataUrl}
                    alt="Selected invoice logo"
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
                    Remove logo
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {editorMode === 'invoice' ? (
          <div className={styles.section}>
            <h3>Payment request</h3>
            {activePro ? (
              <div className={styles.grid}>
                <div className={styles.field}>
                  <label htmlFor="payment-request-kind">Initial payment request</label>
                  <select
                    id="payment-request-kind"
                    value={paymentRequestKind}
                    onChange={(event) => {
                      const next = event.target.value as 'none' | 'deposit' | 'partial';
                      setPaymentRequestKind(next);
                      setPaymentRequestError(null);
                    }}
                  >
                    <option value="none">No specific request</option>
                    <option value="deposit">Deposit</option>
                    <option value="partial">Partial payment</option>
                  </select>
                </div>
                {paymentRequestKind !== 'none' ? (
                  <div className={styles.field}>
                    <label htmlFor="payment-request-amount">
                      Amount ({invoiceOptions.currency})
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
                      Request at least 1.00 and no more than the invoice total. Payments can be
                      recorded in multiple installments.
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
                {invoiceUsageState === 'loading'
                  ? 'Checking PaidQuick Pro access…'
                  : 'PaidQuick Pro access is unavailable right now.'}
              </p>
            ) : (
              <p className={styles.sectionHint}>
                Deposits and partial payment requests are available with PaidQuick Pro.{' '}
                <Link href="/pro">See Pro</Link>
              </p>
            )}
          </div>
        ) : null}

        <div className={styles.section}>
          <h3>Line items</h3>
          <p className={styles.sectionHint}>
            Amounts are in {invoiceOptions.currency}. Tax is rounded to the nearest cent.
          </p>
          {savedServiceLoadState === 'loading' ? (
            <p className={styles.serviceStatus} aria-live="polite">
              Loading saved services…
            </p>
          ) : null}
          {savedServiceLoadState === 'unavailable' ? (
            <output className={styles.serviceStatus}>
              Saved services are unavailable right now. Your invoice draft is still ready to use.
            </output>
          ) : null}
          <div className={styles.lineHeader} aria-hidden="true">
            <span>Description</span>
            <span>Qty</span>
            <span>Rate</span>
            <span />
          </div>
          {draft.lineItems.map((item, index) => (
            <div className={styles.lineRow} key={item.id}>
              <div className={styles.field}>
                <label className={styles.lineFieldLabel} htmlFor={`${item.id}-description`}>
                  Item {index + 1} description
                </label>
                <input
                  id={`${item.id}-description`}
                  value={item.description}
                  onChange={(event) => updateLine(item.id, 'description', event.target.value)}
                  aria-invalid={Boolean(errors[`lineItems.${index}.description`])}
                  aria-describedby={`${item.id}-description-error`}
                  placeholder="Website design"
                />
                <FieldError
                  id={`${item.id}-description-error`}
                  message={errors[`lineItems.${index}.description`]}
                />
                {proToolsAvailable && savedServiceLoadState === 'ready' ? (
                  <div className={styles.serviceTools}>
                    {savedServices.length > 0 ? (
                      <select
                        aria-label={`Apply a saved service to item ${index + 1}`}
                        defaultValue=""
                        onChange={(event) => applySavedService(item.id, event.target.value)}
                      >
                        <option value="">Apply saved service…</option>
                        {savedServices.map((service) => (
                          <option value={service.id} key={service.id}>
                            {service.name} ·{' '}
                            {formatInvoiceMoney(service.rateCents, invoiceOptions.currency)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className={styles.serviceEmptyState}>
                        No saved services yet. Save this line as your first reusable service.
                      </p>
                    )}
                    {savingServiceLineId === item.id ? (
                      <div className={styles.saveServiceForm}>
                        <label className="sr-only" htmlFor={`${item.id}-service-name`}>
                          Saved service name
                        </label>
                        <input
                          id={`${item.id}-service-name`}
                          value={serviceName}
                          onChange={(event) => setServiceName(event.target.value)}
                          placeholder="Service name"
                        />
                        <button type="button" onClick={() => void saveLineAsService(item)}>
                          <Save aria-hidden="true" />
                          Save
                        </button>
                        <button type="button" onClick={() => setSavingServiceLineId(null)}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className={styles.saveServiceButton}
                        onClick={() => startSaveService(item)}
                      >
                        <Save aria-hidden="true" /> Save as service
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
                  Item {index + 1} quantity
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
                  Item {index + 1} rate in {invoiceOptions.currency}
                </label>
                <input
                  id={`${item.id}-rate`}
                  inputMode="decimal"
                  value={item.rate}
                  onChange={(event) => updateLine(item.id, 'rate', event.target.value)}
                  aria-invalid={Boolean(errors[`lineItems.${index}.rate`])}
                  aria-describedby={`${item.id}-rate-error`}
                  placeholder="0.00"
                />
                <FieldError
                  id={`${item.id}-rate-error`}
                  message={errors[`lineItems.${index}.rate`]}
                />
              </div>
              <button
                className={styles.remove}
                type="button"
                onClick={() => removeLine(item.id)}
                aria-label={`Remove item ${index + 1}`}
              >
                <Trash2 aria-hidden="true" className="size-4" />
                <span className={styles.removeLabel}>Remove item</span>
              </button>
            </div>
          ))}
          <FieldError id="line-items-error" message={errors.lineItems} />
          <button type="button" className={styles.addLine} onClick={addLine}>
            <Plus aria-hidden="true" className="mr-1 inline size-4" />
            Add line item
          </button>
        </div>

        <div className={styles.section}>
          <h3>Template</h3>
          <div className={styles.templateGrid} role="radiogroup" aria-label="Invoice template">
            {templateInfo.map((option) => (
              <label className={styles.templateOption} key={option.id}>
                <input
                  type="radio"
                  name="template"
                  value={option.id}
                  checked={template === option.id}
                  onChange={() => setTemplate(option.id)}
                />
                <strong>{option.name}</strong>
                <small>{option.description}</small>
              </label>
            ))}
          </div>
        </div>

        <div className={styles.section}>
          <div className={styles.field}>
            <label htmlFor="notes">
              Notes or payment instructions{' '}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <p id="payment-instructions-help" className={styles.quickFillHelp}>
              Starting point only: replace the recipient placeholder with your details. Tell your
              client to pay the invoice recipient directly; PaidQuick does not process the payment.
            </p>
            <div className={styles.quickFill} aria-describedby="payment-instructions-help">
              <span className={styles.quickFillLabel}>Quick-fill payment instructions</span>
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
            <textarea
              id="notes"
              value={draft.notes}
              onChange={(event) => updateDraft('notes', event.target.value)}
              placeholder="Thank you for your business."
              rows={3}
            />
          </div>
        </div>

        <div className={styles.actions}>
          {editorMode === 'estimate' ||
          sessionPending ||
          invoiceUsageState === 'loading' ||
          (activePro && session?.user) ? (
            <div className={styles.actionButtons}>
              {editorMode === 'estimate' ? (
                <button
                  type="button"
                  className={styles.estimateSaveButton}
                  onClick={() => void saveEstimateDraft()}
                  disabled={estimateSaveBusy || estimateLoadState === 'loading'}
                >
                  <Save aria-hidden="true" />
                  {estimateSaveBusy ? 'Saving estimate…' : 'Save estimate draft'}
                </button>
              ) : sessionPending || invoiceUsageState === 'loading' ? (
                <button type="button" className={styles.estimateSaveButton} disabled>
                  Checking PDF access…
                </button>
              ) : activePro && session?.user ? (
                <>
                  <PdfDownloadButton
                    type="button"
                    variant="default"
                    size="lg"
                    documentSpec={localizeDocumentSpec(
                      result.documentSpec,
                      documentLanguage,
                      editorMode,
                    )}
                    endpoint="/api/invoice-pdf"
                    fileName={result.fileName}
                    trackInvoiceDownload
                    beforeDownload={validateBeforeDownload}
                    onSuccess={() => {
                      setInvoiceUsage((current) =>
                        current && current.remaining !== null
                          ? {
                              ...current,
                              used: current.used + 1,
                              remaining: Math.max(0, current.remaining - 1),
                            }
                          : current,
                      );
                    }}
                    onError={(error) =>
                      setGenerationError(
                        error.message ||
                          'We could not generate that PDF. Check your details and try again.',
                      )
                    }
                  >
                    Download invoice PDF
                  </PdfDownloadButton>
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
                  />
                </>
              ) : null}
            </div>
          ) : null}
          {invoiceUsage ? (
            <div className="mt-4 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm">
              <p className="font-medium text-foreground">
                {invoiceUsage.activePro
                  ? 'Pro includes unlimited invoice PDFs.'
                  : invoiceUsageState === 'unavailable'
                    ? 'We could not check this email’s free invoice PDF allowance. Change or re-enter the address to try again.'
                    : invoiceUsageLookupPending && invoiceUsageRecipient
                      ? 'Checking the free invoice PDF allowance for this address…'
                      : invoiceUsage.remaining === 0
                        ? FREE_INVOICE_LIMIT_MESSAGE
                        : invoiceUsage.remaining === null
                          ? 'Enter your recipient email to check the free invoice PDF allowance.'
                          : `${invoiceUsage.remaining} of ${invoiceUsage.limit ?? 3} free invoice PDFs remaining this month.`}
              </p>
              {invoiceUsage.activePro || invoiceUsage.remaining !== 0 ? (
                <p className="mt-1 text-muted-foreground">
                  {invoiceUsage.activePro
                    ? 'Logo and accent settings are available in your Pro workspace.'
                    : 'Free invoices include “Made with PaidQuick.” Pro keeps invoices unlimited.'}
                </p>
              ) : null}
              {!invoiceUsage.activePro && invoiceUsage.remaining === 0 ? (
                <Button asChild type="button" size="sm" className="mt-3">
                  <Link href="/signup?plan=monthly">Start 7-day Pro trial</Link>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
        {generationError ? (
          <>
            <p className={styles.generationError} role="alert">
              {generationError}
            </p>
            {generationError === FREE_INVOICE_LIMIT_MESSAGE ? (
              <Button asChild type="button" size="sm" className="mt-3">
                <Link href="/signup?plan=monthly">Start 7-day Pro trial</Link>
              </Button>
            ) : null}
          </>
        ) : null}
      </section>

      <aside className={styles.previewPanel} aria-labelledby="preview-heading">
        <span className={styles.previewLabel}>
          {editorMode === 'estimate' ? 'Estimate preview' : 'Live preview'}
        </span>
        <div
          className={`${styles.paper} ${template === 'modern' ? styles.paperModern : ''} ${template === 'minimal' ? styles.paperMinimal : ''}`}
          style={result.accentColor ? { borderTopColor: result.accentColor } : undefined}
        >
          <div className={styles.paperHeader}>
            <div className={styles.paperBrand}>
              {result.documentSpec.logoDataUrl ? (
                <Image
                  src={result.documentSpec.logoDataUrl}
                  alt="Invoice logo"
                  width={104}
                  height={52}
                  className={styles.paperLogo}
                  unoptimized
                />
              ) : null}
              <div>
                <p
                  className={styles.paperTitle}
                  style={result.accentColor ? { color: result.accentColor } : undefined}
                >
                  {editorMode === 'estimate'
                    ? 'ESTIMATE'
                    : template === 'classic'
                      ? 'INVOICE'
                      : template === 'modern'
                        ? draft.businessName || 'PaidQuick'
                        : `Invoice ${draft.invoiceNumber || 'Draft'}`}
                </p>
                <p className={styles.paperMuted}>
                  {template === 'minimal'
                    ? draft.businessName || 'Your business'
                    : draft.invoiceNumber || 'Draft number'}
                </p>
              </div>
            </div>
            <p className={styles.paperMuted}>
              {draft.issueDate || 'Issue date'}
              <br />
              {invoicePaymentTermsLabel(paymentTermsDays)}
              <br />
              Due {draft.dueDate || 'date'}
            </p>
          </div>
          <dl className={styles.paperMeta}>
            <div>
              <dt>From</dt>
              <dd>{draft.businessName || 'Your business'}</dd>
            </div>
            <div>
              <dt>Bill to</dt>
              <dd>{draft.clientName || 'Your client'}</dd>
            </div>
          </dl>
          {draft.lineItems.length > 0 ? (
            <div className={styles.paperTable}>
              {draft.lineItems.map((item, index) => (
                <div className={styles.paperRow} key={item.id}>
                  <span>
                    {item.description || 'Line item'}
                    <small className={styles.paperLineDetail}>
                      {item.quantity || '0'} ×{' '}
                      {formatInvoiceMoney(
                        parseMoneyToCents(item.rate) ?? 0,
                        invoiceOptions.currency,
                      )}
                    </small>
                  </span>
                  <span>
                    {formatInvoiceMoney(
                      totals.lineAmountsCents[index] ?? 0,
                      invoiceOptions.currency,
                    )}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.emptyPreview}>Add a line item to see it here.</p>
          )}
          <div className={styles.paperSummary}>
            <div>
              <span>Subtotal</span>
              <span>{formatInvoiceMoney(totals.subtotalCents, invoiceOptions.currency)}</span>
            </div>
            {totals.discountCents ? (
              <div className={styles.discountRow}>
                <span>Discount</span>
                <span>-{formatInvoiceMoney(totals.discountCents, invoiceOptions.currency)}</span>
              </div>
            ) : null}
            <div>
              <span>Tax</span>
              <span>{formatInvoiceMoney(totals.taxCents, invoiceOptions.currency)}</span>
            </div>
          </div>
          <div
            className={styles.paperTotal}
            style={
              result.accentColor
                ? { borderTopColor: result.accentColor, color: result.accentColor }
                : undefined
            }
          >
            <span>Total</span>
            <span>{formatInvoiceMoney(totals.totalCents, invoiceOptions.currency)}</span>
          </div>
          <p className={styles.paperFooter}>
            {editorMode === 'estimate'
              ? 'Private estimate draft — not an invoice.'
              : result.documentSpec.footer}
          </p>
        </div>
        <h2 id="preview-heading" className="sr-only">
          {editorMode === 'estimate' ? 'Estimate preview' : 'Invoice preview'}
        </h2>
        {showGuestInvoicePdfGate ? (
          <div className={styles.previewActions}>
            <GuestInvoicePdfGate
              documentSpec={localizeDocumentSpec(result.documentSpec, documentLanguage, editorMode)}
              fileName={result.fileName}
              onRecipientEmail={updateGuestInvoiceUsage}
              onValidate={validateBeforeDownload}
            />
          </div>
        ) : null}
      </aside>
    </div>
  );
}
