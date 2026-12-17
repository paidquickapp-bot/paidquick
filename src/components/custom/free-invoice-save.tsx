// @polsia:user-owned — "Save invoice" for signed-in free accounts (option 1, William Dec 16, 2026).
'use client';

import { CheckCircle2, Save } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useUiCopy } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import type { InvoiceDraft, InvoiceEditorOptions } from '@/lib/business/invoice';
import { FREE_INVOICE_TEMPLATE } from '@/lib/business/invoice-templates';
import type { DocumentLanguage } from '@/lib/contracts/document-language';
import { hostedInvoiceCreateResponseSchema } from '@/lib/contracts/hosted-invoice';

/** Set by the after-download card; the next signed-in visit to /invoice saves the invoice once. */
export const SAVE_AFTER_SIGNUP_STORAGE_KEY = 'paidquick:save-invoice-after-signup';

/** Marks the current invoice to be saved automatically right after sign-up (sessionStorage only). */
export function markSaveAfterSignup(storage: Pick<Storage, 'setItem'> | null): void {
  try {
    storage?.setItem(SAVE_AFTER_SIGNUP_STORAGE_KEY, '1');
  } catch {
    // The person can still tap Save invoice after signing up.
  }
}

/** Reads and clears the after-sign-up flag, so the automatic save runs at most once. */
export function takeSaveAfterSignup(
  storage: Pick<Storage, 'getItem' | 'removeItem'> | null,
): boolean {
  try {
    if (storage?.getItem(SAVE_AFTER_SIGNUP_STORAGE_KEY) !== '1') return false;
    storage.removeItem(SAVE_AFTER_SIGNUP_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** The request body a free account sends: classic template, no logo/accent, no deposit request. */
export function freeInvoiceSaveBody(input: {
  draft: InvoiceDraft;
  options: InvoiceEditorOptions;
  paymentTermsDays: number;
  language: DocumentLanguage;
}) {
  return {
    draft: input.draft,
    template: FREE_INVOICE_TEMPLATE,
    clientEmail: '',
    language: input.language,
    options: {
      currency: input.options.currency,
      discount: input.options.discount,
      logoDataUrl: null,
    },
    paymentTermsDays: input.paymentTermsDays,
    paymentRequest: null,
    useAutomaticNumber: true,
  };
}

/**
 * Shown next to Download PDF for a signed-in account without Pro. Saving never blocks or
 * replaces the PDF download. The account gives the invoice its next running number.
 */
export function FreeInvoiceSave({
  draft,
  options,
  paymentTermsDays,
  language,
  canSave,
  onBeforeSave,
  onSaved,
}: {
  draft: InvoiceDraft;
  options: InvoiceEditorOptions;
  paymentTermsDays: number;
  language: DocumentLanguage;
  /** False while the invoice is missing what a saved invoice needs. */
  canSave: boolean;
  /** Shows the editor's missing-info message; returns false to stop the save. */
  onBeforeSave: () => boolean;
  onSaved: (invoiceNumber: string) => void;
}) {
  const copy = useUiCopy().freeSave;
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [savedNumber, setSavedNumber] = useState('');
  const savedSignature = useRef<string | null>(null);
  const autoSaveChecked = useRef(false);
  const signature = JSON.stringify({ ...draft, invoiceNumber: '' });

  const save = useCallback(async () => {
    setState('saving');
    try {
      const result = await apiFetch('/api/invoices', {
        method: 'POST',
        body: JSON.stringify(freeInvoiceSaveBody({ draft, options, paymentTermsDays, language })),
        schema: hostedInvoiceCreateResponseSchema,
      });
      savedSignature.current = signature;
      setSavedNumber(result.invoiceNumber);
      setState('saved');
      onSaved(result.invoiceNumber);
    } catch {
      setState('error');
    }
  }, [draft, options, paymentTermsDays, language, signature, onSaved]);

  // Right after sign-up from the after-download card: save the restored invoice once.
  useEffect(() => {
    if (autoSaveChecked.current || !canSave) return;
    autoSaveChecked.current = true;
    let storage: Storage | null = null;
    try {
      storage = window.sessionStorage;
    } catch {
      storage = null;
    }
    if (takeSaveAfterSignup(storage)) void save();
  }, [canSave, save]);

  const unchangedSinceSave = state === 'saved' && savedSignature.current === signature;

  return (
    <div className="grid gap-1">
      <Button
        type="button"
        variant="outline"
        size="lg"
        disabled={state === 'saving' || unchangedSinceSave}
        onClick={() => {
          if (!onBeforeSave()) return;
          void save();
        }}
      >
        {unchangedSinceSave ? <CheckCircle2 aria-hidden="true" /> : <Save aria-hidden="true" />}
        {state === 'saving' ? copy.saving : copy.save}
      </Button>
      {unchangedSinceSave ? (
        <output className="text-sm">
          {copy.saved(savedNumber)}{' '}
          <Link href="/dashboard/payments" className="font-medium underline">
            {copy.seeList}
          </Link>
        </output>
      ) : state === 'error' ? (
        <p className="text-sm text-destructive" role="alert">
          {copy.error}
        </p>
      ) : null}
    </div>
  );
}
