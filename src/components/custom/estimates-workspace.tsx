// @polsia:user-owned — Pro estimate list and mobile-first editor island.
'use client';

import {
  ArrowRight,
  ExternalLink,
  LoaderCircle,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DocumentLanguageSelect } from '@/components/custom/document-language-select';
import { EmailVerification } from '@/components/custom/email-verification';
import { EstimateDepositConfirmation } from '@/components/custom/estimate-deposit-confirmation';
import { HostedInvoiceSendAction } from '@/components/custom/hosted-invoice-send-action';
import { SavedClientPicker } from '@/components/custom/saved-client-picker';
import { ShareLinkActions } from '@/components/custom/share-link-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import {
  calculateInvoiceTotals,
  type InvoiceDraft,
  type InvoiceLineDraft,
  type InvoiceTemplate,
  type InvoiceValidationErrors,
  parseMoneyToCents,
  validateInvoice,
} from '@/lib/business/invoice';
import { buildShareMessage } from '@/lib/business/share-links';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import {
  type EstimateDetail,
  type EstimateListItem,
  estimateConvertResponseSchema,
  estimateDetailResponseSchema,
  estimateListResponseSchema,
  estimateMutationResponseSchema,
  estimateSendRequestSchema,
  estimateSendResponseSchema,
} from '@/lib/contracts/estimate';
import { invoiceDefaultsResponseSchema } from '@/lib/contracts/invoice-defaults';
import { TRIAL_EMAIL_VERIFICATION_MESSAGE } from '@/lib/contracts/pro-trial';
import type { SavedClientItem } from '@/lib/contracts/saved-client';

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
    invoiceNumber: '',
    issueDate: dateValue(),
    dueDate: dateValue(14),
    taxRate: '0',
    notes: '',
    lineItems: [{ id: 'line-1', description: '', quantity: '1', rate: '' }],
  };
}

function money(cents: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

function dateLabel(value: string | null): string {
  return value
    ? new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value))
    : '—';
}

function statusLabel(status: EstimateListItem['status']): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function errorCause(error: unknown): unknown {
  return error instanceof Error ? error.cause : undefined;
}

function apiErrorMessage(error: unknown): string {
  const cause = errorCause(error);
  if (cause && typeof cause === 'object' && 'error' in cause) return String(cause.error);
  return 'Something went wrong. Please try again.';
}

export function EstimatesWorkspace() {
  const { data: session } = useSession();
  const [items, setItems] = useState<EstimateListItem[]>([]);
  const [selected, setSelected] = useState<EstimateDetail | null>(null);
  const [draft, setDraft] = useState<InvoiceDraft>(() => initialDraft());
  const [template, setTemplate] = useState<InvoiceTemplate>('classic');
  const [clientEmail, setClientEmail] = useState('');
  const [savedClientId, setSavedClientId] = useState('');
  const [language, setLanguage] = useState<DocumentLanguage>('en');
  const [deposit, setDeposit] = useState('');
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [verificationRequired, setVerificationRequired] = useState(false);
  const [sendEstimateId, setSendEstimateId] = useState('');
  const [confirmedRecipient, setConfirmedRecipient] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    InvoiceValidationErrors & { clientEmail?: string; depositCents?: string }
  >({});
  const [loading, setLoading] = useState(true);
  const [loadingEditor, setLoadingEditor] = useState(false);
  const [busy, setBusy] = useState<'save' | 'send' | 'convert' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nextEstimateNumber, setNextEstimateNumber] = useState<string | null>(null);
  const [numberLoadError, setNumberLoadError] = useState<string | null>(null);
  const nextLineId = useRef(2);
  const pendingCreateRef = useRef<{ key: string; payload: string } | null>(null);
  const totals = useMemo(() => calculateInvoiceTotals(draft), [draft]);

  const loadNextEstimateNumber = useCallback(async () => {
    setNextEstimateNumber(null);
    setNumberLoadError(null);
    try {
      const result = await apiFetch('/api/invoice-defaults', {
        schema: invoiceDefaultsResponseSchema,
      });
      setNextEstimateNumber(result.nextEstimateNumber);
      setDraft((current) =>
        current.invoiceNumber ? current : { ...current, invoiceNumber: result.nextEstimateNumber },
      );
    } catch {
      setNumberLoadError('Unable to load the next estimate number. Try New estimate to retry.');
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch('/api/estimates', { schema: estimateListResponseSchema });
      setItems(result.items);
    } catch (loadError) {
      setError(apiErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void loadNextEstimateNumber();
  }, [loadNextEstimateNumber]);

  function resetEditor() {
    setSelected(null);
    setDraft(initialDraft());
    void loadNextEstimateNumber();
    setTemplate('classic');
    setClientEmail('');
    setSavedClientId('');
    setLanguage('en');
    setDeposit('');
    setFieldErrors({});
    pendingCreateRef.current = null;
    nextLineId.current = 2;
  }

  async function openEstimate(id: string) {
    setLoadingEditor(true);
    try {
      const result = await apiFetch(`/api/estimates/${encodeURIComponent(id)}`, {
        schema: estimateDetailResponseSchema,
      });
      setSelected(result.item);
      setDraft(result.item.draft);
      setTemplate(result.item.template);
      setClientEmail(result.item.clientEmail);
      setSavedClientId(result.item.savedClientId ?? '');
      setLanguage(result.item.language);
      setDeposit(result.item.depositCents ? (result.item.depositCents / 100).toFixed(2) : '');
      setFieldErrors({});
    } catch (loadError) {
      toast.error(apiErrorMessage(loadError));
    } finally {
      setLoadingEditor(false);
    }
  }

  function updateDraft<K extends keyof InvoiceDraft>(key: K, value: InvoiceDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    if (key === 'clientName') setSavedClientId('');
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function updateLine(id: string, key: keyof Omit<InvoiceLineDraft, 'id'>, value: string) {
    setDraft((current) => ({
      ...current,
      lineItems: current.lineItems.map((line) =>
        line.id === id ? { ...line, [key]: value } : line,
      ),
    }));
  }

  function addLine() {
    const id = `line-${nextLineId.current++}`;
    setDraft((current) => ({
      ...current,
      lineItems: [...current.lineItems, { id, description: '', quantity: '1', rate: '' }],
    }));
  }

  function removeLine(id: string) {
    setDraft((current) => ({
      ...current,
      lineItems: current.lineItems.filter((line) => line.id !== id),
    }));
  }

  function requestBody() {
    const parsedDeposit = deposit.trim() ? parseMoneyToCents(deposit) : null;
    const errors = validateInvoice(draft);
    if (!clientEmail.trim() || !/^\S+@\S+\.\S+$/.test(clientEmail.trim()))
      errors.clientEmail = 'Enter a valid client email.';
    if (deposit.trim() && parsedDeposit === null) errors.depositCents = 'Use a USD amount.';
    if (parsedDeposit !== null && parsedDeposit > totals.totalCents)
      errors.depositCents = 'Deposit cannot be greater than the estimate total.';
    setFieldErrors(errors);
    if (Object.keys(errors).length) return null;
    return {
      draft,
      template,
      clientEmail: clientEmail.trim(),
      savedClientId: savedClientId || null,
      language,
      depositCents: parsedDeposit,
    };
  }

  async function saveDraft(): Promise<EstimateDetail | null> {
    if (!selected && !nextEstimateNumber) {
      toast.error(numberLoadError ?? 'Loading the next estimate number. Try again shortly.');
      return null;
    }
    const body = requestBody();
    if (!body) return null;
    const creating = selected === null;
    const payload = JSON.stringify(body);
    if (creating && pendingCreateRef.current?.payload !== payload) {
      pendingCreateRef.current = { key: crypto.randomUUID(), payload };
    }
    setBusy('save');
    try {
      const result = await apiFetch(
        selected ? `/api/estimates/${encodeURIComponent(selected.id)}` : '/api/estimates',
        {
          method: selected ? 'PATCH' : 'POST',
          body: JSON.stringify(body),
          ...(creating && pendingCreateRef.current
            ? { headers: { 'Idempotency-Key': pendingCreateRef.current.key } }
            : {}),
          schema: estimateMutationResponseSchema,
        },
      );
      if (creating) pendingCreateRef.current = null;
      setSelected(result.item);
      setDraft(result.item.draft);
      setItems((current) => [result.item, ...current.filter((item) => item.id !== result.item.id)]);
      toast.success('Estimate saved');
      if (creating) void loadNextEstimateNumber();
      return result.item;
    } catch (saveError) {
      const cause = errorCause(saveError);
      if (
        cause &&
        typeof cause === 'object' &&
        'errors' in cause &&
        cause.errors &&
        typeof cause.errors === 'object'
      ) {
        setFieldErrors(
          cause.errors as InvoiceValidationErrors & { clientEmail?: string; depositCents?: string },
        );
      }
      toast.error(apiErrorMessage(saveError));
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function prepareEstimateSend() {
    if (busy) return;
    const saved = await saveDraft();
    if (!saved) return;
    setSendEstimateId(saved.id);
    setConfirmedRecipient(saved.clientEmail);
    setVerificationRequired(false);
    setSendDialogOpen(true);
  }

  async function sendEstimate() {
    if (!sendEstimateId || !confirmedRecipient) return;
    setBusy('send');
    try {
      await apiFetch(`/api/estimates/${encodeURIComponent(sendEstimateId)}/send`, {
        method: 'POST',
        body: JSON.stringify(estimateSendRequestSchema.parse({ confirmedRecipient })),
        schema: estimateSendResponseSchema,
      });
      toast.success('Secure estimate link sent');
      setVerificationRequired(false);
      setSendDialogOpen(false);
      await load();
      await openEstimate(sendEstimateId);
    } catch (sendError) {
      const cause = errorCause(sendError);
      if (
        cause &&
        typeof cause === 'object' &&
        'code' in cause &&
        cause.code === 'email_unverified'
      ) {
        setVerificationRequired(true);
        return;
      }
      if (cause && typeof cause === 'object' && 'recipient' in cause) {
        const nextRecipient = cause.recipient;
        if (typeof nextRecipient === 'string') {
          setConfirmedRecipient(nextRecipient);
          setClientEmail(nextRecipient);
          toast.error('The saved email changed. Review the updated recipient before sending.');
          return;
        }
      }
      toast.error(apiErrorMessage(sendError));
    } finally {
      setBusy(null);
    }
  }

  async function convertEstimate(item: EstimateListItem) {
    if (busy) return;
    setBusy('convert');
    try {
      const result = await apiFetch(`/api/estimates/${encodeURIComponent(item.id)}/convert`, {
        method: 'POST',
        schema: estimateConvertResponseSchema,
      });
      toast.success('Estimate converted into an invoice');
      setItems((current) =>
        current.map((currentItem) =>
          currentItem.id === item.id
            ? {
                ...currentItem,
                status: 'converted',
                convertedHostedInvoiceId: result.invoiceId,
                convertedHostedInvoiceNumber: result.invoiceNumber,
                convertedHostedInvoiceSentAt: null,
                convertedHostedUrl: null,
              }
            : currentItem,
        ),
      );
      await load();
    } catch (convertError) {
      toast.error(apiErrorMessage(convertError));
    } finally {
      setBusy(null);
    }
  }

  if (loading)
    return (
      <div
        className="flex min-h-80 items-center justify-center text-sm text-muted-foreground"
        aria-busy="true"
      >
        <LoaderCircle
          className="mr-2 size-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        Loading estimates…
      </div>
    );
  if (error)
    return (
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle>Estimates are unavailable</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void load()}>
            <RefreshCw />
            Try again
          </Button>
          <Button asChild variant="link" className="ml-2">
            <Link href="/pro">Check Pro access</Link>
          </Button>
        </CardContent>
      </Card>
    );

  return (
    <div className="grid gap-6">
      <section className="flex flex-col gap-4 rounded-2xl border border-primary/20 bg-primary/[0.06] p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <Badge>Pro estimates</Badge>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            Get a clear yes before the invoice.
          </h1>
          <p className="mt-2 max-w-2xl leading-7 text-muted-foreground">
            Build a polished estimate, send a secure review link, and track the client&apos;s
            decision before any invoice work begins.
          </p>
        </div>
        <Button type="button" onClick={resetEditor}>
          <Plus />
          New estimate
        </Button>
      </section>

      <section className="grid gap-4" aria-labelledby="estimate-list-heading">
        <div>
          <h2 id="estimate-list-heading" className="text-xl font-semibold">
            Your estimates
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Drafts stay private until you send them.
          </p>
        </div>
        {items.length === 0 ? (
          <Card>
            <CardContent className="grid gap-3 p-8 text-center">
              <p className="font-medium">No estimates yet</p>
              <p className="text-sm text-muted-foreground">
                Create your first estimate and send a client a secure approval link.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3">
            {items.map((item) => (
              <EstimateRow
                key={item.id}
                item={item}
                onEdit={() => void openEstimate(item.id)}
                onConvert={() => void convertEstimate(item)}
                onConfirmed={() => void load()}
                busy={busy === 'convert'}
              />
            ))}
          </div>
        )}
      </section>

      <Card id="estimate-editor">
        <CardHeader>
          <CardTitle>
            {selected ? `Edit ${selected.estimateNumber}` : 'Create an estimate'}
          </CardTitle>
          <CardDescription>
            {selected !== null && selected.status !== 'draft'
              ? 'This estimate is locked after sending. Use the secure link or convert it below.'
              : 'Your draft is saved to your private Pro workspace when you save it.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!selected && numberLoadError ? (
            <p className="mb-4 text-sm text-destructive" role="alert">
              {numberLoadError}
            </p>
          ) : null}
          {loadingEditor ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />
              Loading draft…
            </div>
          ) : (
            <EstimateEditor
              draft={draft}
              clientEmail={clientEmail}
              savedClientId={savedClientId}
              language={language}
              deposit={deposit}
              totals={totals}
              errors={fieldErrors}
              locked={selected?.status !== undefined && selected.status !== 'draft'}
              setDraft={updateDraft}
              setLanguage={setLanguage}
              setClientEmail={(value) => {
                setClientEmail(value);
                setSavedClientId('');
              }}
              onSavedClientSelect={(client) => {
                setSavedClientId(client?.id ?? '');
                if (client) {
                  setLanguage(client.language);
                  setDraft((current) => ({
                    ...current,
                    clientName: client.company?.trim() || client.name,
                  }));
                  setClientEmail(client.email ?? '');
                }
              }}
              setDeposit={setDeposit}
              updateLine={updateLine}
              addLine={addLine}
              removeLine={removeLine}
              onSave={() => void saveDraft()}
              onSend={() => void prepareEstimateSend()}
              busy={busy}
              saveDisabled={!selected && !nextEstimateNumber}
            />
          )}
        </CardContent>
      </Card>
      <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm estimate recipient</DialogTitle>
            <DialogDescription>
              The estimate approval link will be sent to the address shown here.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border bg-muted/40 p-4 text-sm">
            <p className="text-muted-foreground">Recipient</p>
            <p className="mt-1 break-all font-semibold">{confirmedRecipient}</p>
            {selected?.recipientSource === 'document_snapshot' ? (
              <p className="mt-3 text-xs text-muted-foreground">
                This older estimate uses the recipient email saved on the document. Update the saved
                client before sending if that snapshot is out of date.
              </p>
            ) : null}
          </div>
          {verificationRequired ? (
            <section className="grid gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
              <p className="text-sm font-medium text-foreground" role="alert">
                {TRIAL_EMAIL_VERIFICATION_MESSAGE}
              </p>
              {session?.user?.email ? (
                <EmailVerification
                  email={session.user.email}
                  callbackURL="/dashboard/estimates"
                  showHeading={false}
                  showDescription={false}
                />
              ) : null}
            </section>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSendDialogOpen(false)}
              disabled={busy === 'send'}
            >
              Cancel
            </Button>
            <Button type="button" onClick={() => void sendEstimate()} disabled={busy === 'send'}>
              {busy === 'send' ? 'Sending…' : 'Send estimate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EstimateRow({
  item,
  onEdit,
  onConvert,
  onConfirmed,
  busy,
}: {
  item: EstimateListItem;
  onEdit: () => void;
  onConvert: () => void;
  onConfirmed: () => void;
  busy: boolean;
}) {
  return (
    <Card>
      <CardContent className="grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{item.estimateNumber}</h3>
            <Badge variant={item.status === 'accepted' ? 'default' : 'secondary'}>
              {statusLabel(item.status)}
            </Badge>
          </div>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {item.clientName} · {money(item.totalCents)}
            {item.depositCents ? ` · ${money(item.depositCents)} deposit` : ''}
          </p>
          {item.depositReport ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Deposit {item.depositReport.status === 'confirmed' ? 'confirmed' : 'reported'}:{' '}
              {money(item.depositReport.reportedAmountCents)}
            </p>
          ) : null}
          <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-1 text-xs text-muted-foreground sm:grid-cols-4">
            <div>
              <dt>Sent</dt>
              <dd>{dateLabel(item.sentAt)}</dd>
            </div>
            <div>
              <dt>Viewed</dt>
              <dd>{dateLabel(item.firstViewedAt)}</dd>
            </div>
            <div>
              <dt>Decision</dt>
              <dd>{dateLabel(item.decisionAt)}</dd>
            </div>
            <div>
              <dt>Converted</dt>
              <dd>{dateLabel(item.convertedAt)}</dd>
            </div>
          </dl>
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <Button type="button" variant="outline" size="sm" onClick={onEdit}>
            {item.status === 'draft' ? 'Edit' : 'Details'}
          </Button>
          {item.status !== 'draft' ? (
            <Button asChild type="button" variant="ghost" size="sm">
              <Link href={item.reviewUrl} target="_blank" rel="noreferrer">
                <ExternalLink />
                Review link
              </Link>
            </Button>
          ) : null}
          {item.status === 'sent' ? (
            <ShareLinkActions
              url={item.reviewUrl}
              message={buildShareMessage({
                kind: 'estimate',
                language: item.language,
                clientName: item.clientName,
                documentNumber: item.estimateNumber,
                total: money(item.totalCents),
                link: item.reviewUrl,
              })}
            />
          ) : null}
          {item.status === 'accepted' ? (
            <>
              {item.depositReport?.status === 'reported' ? (
                <EstimateDepositConfirmation
                  estimateId={item.id}
                  reportId={item.depositReport.id}
                  onConfirmed={onConfirmed}
                />
              ) : null}
              <Button type="button" size="sm" onClick={onConvert} disabled={busy}>
                <ArrowRight />
                {busy ? 'Converting…' : 'Convert'}
              </Button>
            </>
          ) : null}
          {item.status === 'converted' && item.convertedHostedInvoiceId ? (
            item.convertedHostedInvoiceSentAt && item.convertedHostedUrl ? (
              <Button asChild type="button" size="sm">
                <Link href={item.convertedHostedUrl} target="_blank" rel="noreferrer">
                  <ExternalLink />
                  Open invoice
                </Link>
              </Button>
            ) : item.convertedHostedInvoiceNumber ? (
              <HostedInvoiceSendAction
                invoiceId={item.convertedHostedInvoiceId}
                invoiceNumber={item.convertedHostedInvoiceNumber}
                onSent={onConfirmed}
              />
            ) : (
              <span className="flex items-center px-2 text-xs text-muted-foreground">
                This invoice is a draft. Send it to make the client link available.
              </span>
            )
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

type EditorProps = {
  draft: InvoiceDraft;
  clientEmail: string;
  savedClientId: string;
  language: DocumentLanguage;
  deposit: string;
  totals: ReturnType<typeof calculateInvoiceTotals>;
  errors: InvoiceValidationErrors & { clientEmail?: string; depositCents?: string };
  locked: boolean;
  setDraft: <K extends keyof InvoiceDraft>(key: K, value: InvoiceDraft[K]) => void;
  setLanguage: (value: DocumentLanguage) => void;
  setClientEmail: (value: string) => void;
  onSavedClientSelect: (client: SavedClientItem | null) => void;
  setDeposit: (value: string) => void;
  updateLine: (id: string, key: keyof Omit<InvoiceLineDraft, 'id'>, value: string) => void;
  addLine: () => void;
  removeLine: (id: string) => void;
  onSave: () => void;
  onSend: () => void;
  busy: 'save' | 'send' | 'convert' | null;
  saveDisabled: boolean;
};

function EstimateEditor({
  draft,
  clientEmail,
  savedClientId,
  language,
  deposit,
  totals,
  errors,
  locked,
  setDraft,
  setLanguage,
  setClientEmail,
  onSavedClientSelect,
  setDeposit,
  updateLine,
  addLine,
  removeLine,
  onSave,
  onSend,
  busy,
  saveDisabled,
}: EditorProps) {
  const field = (
    id: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    type = 'text',
    message?: string,
    readOnly = false,
  ) => (
    <label htmlFor={id} className="grid gap-1.5 text-sm font-medium">
      {label}
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={locked}
        readOnly={readOnly}
        aria-invalid={Boolean(message)}
      />
      {message ? <span className="text-xs font-normal text-destructive">{message}</span> : null}
    </label>
  );
  return (
    <div className="grid gap-7">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-3 rounded-xl border p-4">
          <h3 className="font-medium">Your details</h3>
          {field(
            'estimate-business-name',
            'Business or full name',
            draft.businessName,
            (value) => setDraft('businessName', value),
            'text',
            errors.businessName,
          )}
          {field('estimate-business-contact', 'Email or phone', draft.businessContact, (value) =>
            setDraft('businessContact', value),
          )}
          <label htmlFor="estimate-business-address" className="grid gap-1.5 text-sm font-medium">
            Address
            <Textarea
              id="estimate-business-address"
              value={draft.businessAddress}
              onChange={(event) => setDraft('businessAddress', event.target.value)}
              disabled={locked}
              rows={2}
            />
          </label>
        </div>
        <div className="grid gap-3 rounded-xl border p-4">
          <h3 className="font-medium">Client details</h3>
          <SavedClientPicker
            id="estimate-saved-client"
            clientName={draft.clientName}
            selectedClientId={savedClientId}
            onSelect={onSavedClientSelect}
            enabled={!locked}
          />
          <DocumentLanguageSelect
            id="estimate-document-language"
            value={language}
            onChange={setLanguage}
            disabled={locked}
          />
          {field(
            'estimate-client-name',
            'Client or company name',
            draft.clientName,
            (value) => setDraft('clientName', value),
            'text',
            errors.clientName,
          )}
          {field(
            'estimate-client-email',
            'Client email',
            clientEmail,
            setClientEmail,
            'email',
            errors.clientEmail,
          )}
          {field(
            'estimate-client-contact',
            'Client phone or other contact',
            draft.clientContact,
            (value) => setDraft('clientContact', value),
          )}
          <label htmlFor="estimate-client-address" className="grid gap-1.5 text-sm font-medium">
            Address
            <Textarea
              id="estimate-client-address"
              value={draft.clientAddress}
              onChange={(event) => setDraft('clientAddress', event.target.value)}
              disabled={locked}
              rows={2}
            />
          </label>
        </div>
      </div>
      <div className="grid gap-4 rounded-xl border p-4">
        <h3 className="font-medium">Estimate details</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {field(
            'estimate-number',
            'Estimate number',
            draft.invoiceNumber,
            (value) => setDraft('invoiceNumber', value),
            'text',
            errors.invoiceNumber,
            true,
          )}
          {field(
            'estimate-issue-date',
            'Issue date',
            draft.issueDate,
            (value) => setDraft('issueDate', value),
            'date',
            errors.issueDate,
          )}
          {field(
            'estimate-due-date',
            'Due date',
            draft.dueDate,
            (value) => setDraft('dueDate', value),
            'date',
            errors.dueDate,
          )}
          {field(
            'estimate-tax-rate',
            'Tax rate (%)',
            draft.taxRate,
            (value) => setDraft('taxRate', value),
            'text',
            errors.taxRate,
          )}
        </div>
      </div>
      <div className="grid gap-4 rounded-xl border p-4">
        <div>
          <h3 className="font-medium">Line items</h3>
          <p className="text-sm text-muted-foreground">
            Use a clear description and fixed USD rate for each item.
          </p>
        </div>
        {draft.lineItems.map((line, index) => (
          <div
            key={line.id}
            className="grid gap-3 rounded-lg bg-muted/40 p-3 sm:grid-cols-[minmax(0,1fr)_6rem_7rem_auto] sm:items-start"
          >
            {field(
              `${line.id}-description`,
              `Item ${index + 1}`,
              line.description,
              (value) => updateLine(line.id, 'description', value),
              'text',
              errors[`lineItems.${index}.description`],
            )}
            {field(
              `${line.id}-quantity`,
              'Qty',
              line.quantity,
              (value) => updateLine(line.id, 'quantity', value),
              'text',
              errors[`lineItems.${index}.quantity`],
            )}
            {field(
              `${line.id}-rate`,
              'Rate (USD)',
              line.rate,
              (value) => updateLine(line.id, 'rate', value),
              'text',
              errors[`lineItems.${index}.rate`],
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mt-6"
              onClick={() => removeLine(line.id)}
              disabled={locked || draft.lineItems.length === 1}
              aria-label={`Remove item ${index + 1}`}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        {errors.lineItems ? <p className="text-xs text-destructive">{errors.lineItems}</p> : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={addLine}
          disabled={locked}
        >
          <Plus />
          Add line item
        </Button>
        <div className="flex justify-end border-t pt-3 text-lg font-semibold">
          Total: {money(totals.totalCents)}
        </div>
      </div>
      <div className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <label htmlFor="estimate-deposit" className="text-sm font-medium">
            Optional fixed deposit (USD)
          </label>
          <Input
            id="estimate-deposit"
            inputMode="decimal"
            placeholder="No deposit"
            value={deposit}
            onChange={(event) => setDeposit(event.target.value)}
            disabled={locked}
            aria-invalid={Boolean(errors.depositCents)}
          />
          {errors.depositCents ? (
            <span className="text-xs text-destructive">{errors.depositCents}</span>
          ) : (
            <p className="text-xs text-muted-foreground">
              This amount is saved with the estimate for your records. Estimate approval does not
              collect payment.
            </p>
          )}
        </div>
        <label htmlFor="estimate-notes" className="grid gap-1.5 text-sm font-medium">
          Notes
          <textarea
            id="estimate-notes"
            className="min-h-24 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
            value={draft.notes}
            onChange={(event) => setDraft('notes', event.target.value)}
            disabled={locked}
          />
        </label>
      </div>
      {!locked ? (
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onSave}
            disabled={Boolean(busy) || saveDisabled}
          >
            {busy === 'save' ? (
              <LoaderCircle className="animate-spin motion-reduce:animate-none" />
            ) : null}
            Save draft
          </Button>
          <Button type="button" onClick={onSend} disabled={Boolean(busy) || saveDisabled}>
            {busy === 'send' ? (
              <LoaderCircle className="animate-spin motion-reduce:animate-none" />
            ) : (
              <Send />
            )}
            Send secure link
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          This estimate is locked after sending. Use the review link above to see the client view.
        </p>
      )}
    </div>
  );
}
