// @polsia:user-owned
'use client';

import { Check, Download, Loader2 } from 'lucide-react';
import type * as React from 'react';
import { useState } from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { trackProductEvent } from '@/lib/business/product-events-client';
import type { DocumentSpec } from '@/lib/pdf/schema';

export interface PdfDownloadButtonProps
  extends Omit<ButtonProps, 'onClick' | 'onError' | 'children'> {
  documentSpec: DocumentSpec;
  fileName?: string;
  children?: React.ReactNode;
  beforeDownload?: () => boolean | Promise<boolean>;
  trackInvoiceDownload?: boolean;
  endpoint?: string;
  /**
   * Server-rendered PDF URL fetched with GET instead of POSTing `documentSpec`
   * (used for stored hosted invoices and estimates so they render with their
   * saved design).
   */
  downloadUrl?: string;
  onSuccess?: () => void;
  onError?: (error: Error) => void;
  /** Visible text while the PDF is generated. */
  loadingLabel?: string;
  /** Visible text after a successful download. */
  downloadedLabel?: string;
}

export function PdfDownloadButton({
  documentSpec,
  fileName = 'document.pdf',
  children = 'Download PDF',
  beforeDownload,
  trackInvoiceDownload = false,
  endpoint = '/api/pdf/document',
  downloadUrl,
  onSuccess,
  onError,
  loadingLabel = 'Preparing PDF...',
  downloadedLabel = 'Downloaded.',
  disabled,
  ...props
}: PdfDownloadButtonProps) {
  const [downloadState, setDownloadState] = useState<'idle' | 'loading' | 'downloaded'>('idle');
  const loading = downloadState === 'loading';

  async function handleDownload() {
    if (loading) return;
    setDownloadState('idle');
    try {
      if (beforeDownload && !(await beforeDownload())) return;
      setDownloadState('loading');
      const res = downloadUrl
        ? await fetch(downloadUrl, { method: 'GET' })
        : await fetch(endpoint, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(documentSpec),
          });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as { error?: unknown } | null;
        const message =
          typeof payload?.error === 'string'
            ? payload.error
            : `PDF generation failed: ${res.status}`;
        throw new Error(message, { cause: payload });
      }
      const contentType = res.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase();
      if (contentType !== 'application/pdf') {
        const payload = (await res.json().catch(() => null)) as { error?: unknown } | null;
        const message =
          typeof payload?.error === 'string'
            ? payload.error
            : 'PDF generation returned an invalid file.';
        throw new Error(message, { cause: payload });
      }
      const blob = await res.blob();
      if (blob.size === 0) throw new Error('PDF generation returned an empty file.');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      setDownloadState('downloaded');
      try {
        onSuccess?.();
      } finally {
        if (trackInvoiceDownload) {
          void trackProductEvent('pdf_downloaded');
        }
      }
      link.remove();
      // Some in-app browsers open the PDF after this handler returns; keep the URL alive briefly.
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      setDownloadState('idle');
      onError?.(error instanceof Error ? error : new Error('PDF generation failed.'));
    }
  }

  return (
    <Button onClick={handleDownload} disabled={disabled || loading} {...props}>
      {loading ? (
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      ) : downloadState === 'downloaded' ? (
        <Check aria-hidden="true" className="size-4" />
      ) : (
        <Download aria-hidden="true" className="size-4" />
      )}
      <span>
        {loading ? loadingLabel : downloadState === 'downloaded' ? downloadedLabel : children}
      </span>
    </Button>
  );
}
