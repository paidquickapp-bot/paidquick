// @polsia:user-owned — "Share PDF" for the free invoice tool (Web Share API with a file).
//
// On phones that support sharing files (navigator.canShare({ files })) the generated PDF
// goes straight to the share sheet — WhatsApp, Messages, email. Elsewhere it falls back to
// a normal download. The button only renders where the Web Share API exists.
'use client';

import { Loader2, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useUiCopy, useUiLanguage } from '@/components/custom/ui-language';
import { Button } from '@/components/ui/button';
import { translateUiMessage } from '@/lib/i18n/ui-copy';
import type { DocumentSpec } from '@/lib/pdf/schema';

async function fetchPdf(endpoint: string, documentSpec: DocumentSpec): Promise<Blob> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(documentSpec),
  });
  const contentType = response.headers.get('content-type')?.split(';', 1)[0]?.trim();
  if (!response.ok || contentType !== 'application/pdf') {
    const payload = (await response.json().catch(() => null)) as { error?: unknown } | null;
    throw new Error(typeof payload?.error === 'string' ? payload.error : '');
  }
  const blob = await response.blob();
  if (blob.size === 0) throw new Error('');
  return blob;
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function SharePdfButton({
  documentSpec,
  endpoint,
  fileName,
  shareTitle,
  beforeShare,
  onError,
}: {
  documentSpec: DocumentSpec;
  endpoint: string;
  fileName: string;
  shareTitle?: string;
  beforeShare: () => boolean;
  onError: (message: string) => void;
}) {
  const copy = useUiCopy().editor;
  const { language } = useUiLanguage();
  const [supported, setSupported] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  // Some browsers (iOS Safari) only allow navigator.share right after a tap. If the PDF
  // took too long to generate, keep it and share on the next tap.
  const prepared = useRef<{ key: string; file: File } | null>(null);
  const specKey = `${fileName}:${JSON.stringify(documentSpec)}`;

  useEffect(() => {
    if (prepared.current && prepared.current.key !== specKey) {
      prepared.current = null;
      setReady(false);
    }
  }, [specKey]);

  useEffect(() => {
    setSupported(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
  }, []);

  if (!supported) return null;

  async function shareFile(file: File) {
    const shareData: ShareData = { files: [file], ...(shareTitle ? { title: shareTitle } : {}) };
    if (typeof navigator.canShare !== 'function' || !navigator.canShare({ files: [file] })) {
      downloadBlob(file, fileName);
      return;
    }
    try {
      await navigator.share(shareData);
      prepared.current = null;
      setReady(false);
    } catch (error) {
      // Closing the share sheet is not an error worth showing.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        prepared.current = { key: specKey, file };
        setReady(true);
        return;
      }
      downloadBlob(file, fileName);
    }
  }

  async function share() {
    if (busy) return;
    if (prepared.current?.key === specKey) {
      await shareFile(prepared.current.file);
      return;
    }
    if (!beforeShare()) return;
    setBusy(true);
    try {
      const blob = await fetchPdf(endpoint, documentSpec);
      await shareFile(new File([blob], fileName, { type: 'application/pdf' }));
    } catch (error) {
      const message = error instanceof Error && error.message ? error.message : '';
      onError(message ? translateUiMessage(message, language) : copy.shareError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={() => void share()}
      disabled={busy}
      title={copy.shareHint}
    >
      {busy ? (
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      ) : (
        <Share2 aria-hidden="true" className="size-4" />
      )}
      <span>{busy ? copy.sharingPdf : ready ? copy.shareReady : copy.sharePdf}</span>
    </Button>
  );
}
