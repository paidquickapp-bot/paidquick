// @polsia:user-owned — Pro owner control for job photos and file attachments (permits, receipts)
// on an invoice, an estimate, or an unsaved editor draft. Phones open the camera directly.
'use client';

import { Camera, FileText, ImagePlus, LoaderCircle, Paperclip, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { formatAttachmentSize } from '@/components/custom/job-attachments-gallery';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import { prepareJobPhoto } from '@/lib/business/job-photo-image';
import {
  type JobAttachment,
  type JobAttachmentLabel,
  type JobAttachmentTarget,
  jobAttachmentItemResponseSchema,
  jobAttachmentListResponseSchema,
  MAX_JOB_ATTACHMENT_BYTES,
  MAX_JOB_ATTACHMENT_CAPTION,
  MAX_JOB_ATTACHMENTS,
} from '@/lib/contracts/job-attachments';

const COPY = {
  en: {
    takePhoto: 'Take photo',
    choosePhotos: 'Choose photos',
    attachPdf: 'Attach PDF',
    help: 'Before and after photos, permits, receipts or warranties. Your client sees them on the invoice link and in the PDF.',
    count: (n: number, max: number) => `${n} of ${max}`,
    nextLabel: 'Label new photos',
    before: 'Before',
    after: 'After',
    none: 'No label',
    caption: 'Caption (optional)',
    captionPlaceholderPhoto: 'e.g. New fence posts, back yard',
    captionPlaceholderFile: 'e.g. City building permit',
    remove: 'Remove',
    uploading: 'Uploading…',
    loading: 'Loading attachments…',
    empty: 'No photos or files yet.',
    full: `You can attach up to ${MAX_JOB_ATTACHMENTS} photos and files.`,
    pdfTooBig: 'PDF files must be smaller than 8 MB.',
    notPdf: 'Choose a PDF file. Add pictures with Take photo or Choose photos.',
    photoUnreadable: 'This photo could not be read. Try a JPG or PNG.',
    failed: 'Could not attach this file. Please try again.',
    removeFailed: 'Could not remove it. Please try again.',
    saveFailed: 'Could not save that change.',
    added: (n: number) => (n === 1 ? 'Attached.' : `${n} attached.`),
  },
  es: {
    takePhoto: 'Tomar foto',
    choosePhotos: 'Elegir fotos',
    attachPdf: 'Adjuntar PDF',
    help: 'Fotos de antes y después, permisos, recibos o garantías. Tu cliente las ve en el enlace de la factura y en el PDF.',
    count: (n: number, max: number) => `${n} de ${max}`,
    nextLabel: 'Etiqueta para fotos nuevas',
    before: 'Antes',
    after: 'Después',
    none: 'Sin etiqueta',
    caption: 'Descripción (opcional)',
    captionPlaceholderPhoto: 'p. ej. Postes nuevos de la cerca, patio',
    captionPlaceholderFile: 'p. ej. Permiso de construcción de la ciudad',
    remove: 'Quitar',
    uploading: 'Subiendo…',
    loading: 'Cargando archivos…',
    empty: 'Todavía no hay fotos ni archivos.',
    full: `Puedes adjuntar hasta ${MAX_JOB_ATTACHMENTS} fotos y archivos.`,
    pdfTooBig: 'Los PDF deben pesar menos de 8 MB.',
    notPdf: 'Elige un archivo PDF. Agrega imágenes con Tomar foto o Elegir fotos.',
    photoUnreadable: 'No se pudo leer esta foto. Prueba con JPG o PNG.',
    failed: 'No se pudo adjuntar el archivo. Inténtalo de nuevo.',
    removeFailed: 'No se pudo quitar. Inténtalo de nuevo.',
    saveFailed: 'No se pudo guardar el cambio.',
    added: (n: number) => (n === 1 ? 'Adjuntado.' : `${n} adjuntados.`),
  },
} as const;

type Language = keyof typeof COPY;

function serverMessage(error: unknown): string | null {
  if (error instanceof Error && error.cause && typeof error.cause === 'object') {
    const cause = error.cause as { error?: unknown };
    if (typeof cause.error === 'string') return cause.error;
  }
  return null;
}

function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error('read_failed'));
    reader.onload = () => {
      const result = String(reader.result ?? '');
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.readAsDataURL(file);
  });
}

function AttachmentRow({
  item,
  language,
  onChange,
  onRemove,
}: {
  item: JobAttachment;
  language: Language;
  onChange: (item: JobAttachment) => void;
  onRemove: (id: string) => void;
}) {
  const text = COPY[language];
  const captionId = useId();
  const [caption, setCaption] = useState(item.caption ?? '');
  const [removing, setRemoving] = useState(false);

  async function save(update: { caption?: string | null; label?: JobAttachmentLabel | null }) {
    try {
      const response = await apiFetch(`/api/job-attachments/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(update),
        schema: jobAttachmentItemResponseSchema,
      });
      onChange(response.item);
    } catch (error) {
      toast.error(serverMessage(error) ?? text.saveFailed);
    }
  }

  async function remove() {
    setRemoving(true);
    try {
      await apiFetch(`/api/job-attachments/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      onRemove(item.id);
    } catch (error) {
      toast.error(serverMessage(error) ?? text.removeFailed);
      setRemoving(false);
    }
  }

  const isPhoto = item.kind === 'photo';
  const size = formatAttachmentSize(item.sizeBytes);

  return (
    <li className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 rounded-xl border border-border bg-card p-2.5">
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="relative flex size-[4.5rem] items-center justify-center overflow-hidden rounded-lg border border-border bg-muted"
      >
        {isPhoto ? (
          // biome-ignore lint/performance/noImgElement: remote Spaces URLs are not in next/image remotePatterns.
          <img src={item.url} alt="" className="size-full object-cover" loading="lazy" />
        ) : (
          <FileText aria-hidden="true" className="size-7 text-primary" />
        )}
        <span className="sr-only">{item.fileName ?? item.kind}</span>
      </a>
      <div className="grid min-w-0 gap-1.5">
        <div className="flex min-w-0 items-center gap-2">
          {isPhoto ? (
            <select
              aria-label={text.nextLabel}
              className="h-8 rounded-md border border-input bg-background px-2 text-sm"
              value={item.label ?? 'none'}
              onChange={(event) => {
                const value = event.target.value;
                const label = value === 'before' || value === 'after' ? value : null;
                onChange({ ...item, label });
                void save({ label });
              }}
            >
              <option value="before">{text.before}</option>
              <option value="after">{text.after}</option>
              <option value="none">{text.none}</option>
            </select>
          ) : (
            <span className="min-w-0 truncate text-sm font-semibold text-foreground">
              {item.fileName ?? 'PDF'}
              {size ? <span className="font-normal text-muted-foreground"> · {size}</span> : null}
            </span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="ml-auto h-8 px-2 text-muted-foreground"
            disabled={removing}
            onClick={() => void remove()}
          >
            {removing ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <Trash2 aria-hidden="true" />
            )}
            <span className="sr-only sm:not-sr-only">{text.remove}</span>
          </Button>
        </div>
        <label htmlFor={captionId} className="sr-only">
          {text.caption}
        </label>
        <input
          id={captionId}
          className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
          value={caption}
          maxLength={MAX_JOB_ATTACHMENT_CAPTION}
          placeholder={isPhoto ? text.captionPlaceholderPhoto : text.captionPlaceholderFile}
          onChange={(event) => setCaption(event.target.value)}
          onBlur={() => {
            const next = caption.trim() || null;
            if (next !== (item.caption ?? null)) void save({ caption: next });
          }}
        />
      </div>
    </li>
  );
}

export function JobAttachmentsManager({
  target,
  language = 'en',
  onCountChange,
}: {
  target: JobAttachmentTarget;
  language?: Language;
  onCountChange?: (count: number) => void;
}) {
  const text = COPY[language];
  const cameraInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const pdfInput = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<JobAttachment[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [nextLabel, setNextLabel] = useState<JobAttachmentLabel | 'none'>('before');
  const targetKey = `${target.type}:${target.id}`;

  const load = useCallback(async () => {
    const [type, id] = targetKey.split(':');
    try {
      const response = await apiFetch(
        `/api/job-attachments?type=${encodeURIComponent(type ?? '')}&id=${encodeURIComponent(id ?? '')}`,
        { schema: jobAttachmentListResponseSchema },
      );
      setItems(response.items);
    } catch {
      setItems([]);
    }
  }, [targetKey]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (items) onCountChange?.(items.length);
  }, [items, onCountChange]);

  const count = items?.length ?? 0;
  const full = count >= MAX_JOB_ATTACHMENTS;

  async function upload(files: File[], kind: 'photo' | 'file') {
    if (files.length === 0) return;
    const room = MAX_JOB_ATTACHMENTS - count;
    if (room <= 0) {
      toast.error(text.full);
      return;
    }
    if (files.length > room) toast.message(text.full);
    setBusy(true);
    let added = 0;
    try {
      for (const file of files.slice(0, room)) {
        let payload: { fileName: string; mimeType: string; data: string };
        try {
          if (kind === 'photo') {
            payload = await prepareJobPhoto(file);
          } else {
            const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
            if (!isPdf) {
              toast.error(text.notPdf);
              continue;
            }
            if (file.size > MAX_JOB_ATTACHMENT_BYTES) {
              toast.error(text.pdfTooBig);
              continue;
            }
            payload = {
              fileName: file.name,
              mimeType: 'application/pdf',
              data: await readAsBase64(file),
            };
          }
        } catch {
          toast.error(kind === 'photo' ? text.photoUnreadable : text.failed);
          continue;
        }
        try {
          const response = await apiFetch('/api/job-attachments', {
            method: 'POST',
            body: JSON.stringify({
              target,
              kind,
              file: payload,
              label: kind === 'photo' && nextLabel !== 'none' ? nextLabel : null,
            }),
            schema: jobAttachmentItemResponseSchema,
          });
          added += 1;
          setItems((current) => [...(current ?? []), response.item]);
        } catch (error) {
          toast.error(serverMessage(error) ?? text.failed);
          break;
        }
      }
      if (added > 0) {
        toast.success(text.added(added));
        // After the first "Before" photos, the next ones are usually "After".
        if (kind === 'photo' && nextLabel === 'before') setNextLabel('after');
      }
    } finally {
      setBusy(false);
    }
  }

  function pick(event: React.ChangeEvent<HTMLInputElement>, kind: 'photo' | 'file') {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    void upload(files, kind);
  }

  return (
    <div className="grid gap-3">
      <p className="text-sm leading-6 text-muted-foreground">{text.help}</p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button
          type="button"
          onClick={() => cameraInput.current?.click()}
          disabled={busy || full || items === null}
        >
          <Camera aria-hidden="true" />
          {text.takePhoto}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => photoInput.current?.click()}
          disabled={busy || full || items === null}
        >
          <ImagePlus aria-hidden="true" />
          {text.choosePhotos}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => pdfInput.current?.click()}
          disabled={busy || full || items === null}
        >
          <Paperclip aria-hidden="true" />
          {text.attachPdf}
        </Button>
      </div>
      {/* capture="environment" opens the back camera directly on phones. */}
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => pick(event, 'photo')}
      />
      <input
        ref={photoInput}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => pick(event, 'photo')}
      />
      <input
        ref={pdfInput}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => pick(event, 'file')}
      />

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">{text.nextLabel}:</span>
        {(['before', 'after', 'none'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={nextLabel === value}
            onClick={() => setNextLabel(value)}
            className={`h-8 rounded-full border px-3 text-xs font-semibold ${
              nextLabel === value
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-background text-foreground'
            }`}
          >
            {text[value]}
          </button>
        ))}
        <span className="ml-auto text-xs font-medium text-muted-foreground" aria-live="polite">
          {busy ? text.uploading : text.count(count, MAX_JOB_ATTACHMENTS)}
        </span>
      </div>

      {items === null ? (
        <p className="text-sm text-muted-foreground">{text.loading}</p>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground">
          {text.empty}
        </p>
      ) : (
        <ul className="grid gap-2">
          {items.map((item) => (
            <AttachmentRow
              key={item.id}
              item={item}
              language={language}
              onChange={(updated) =>
                setItems((current) =>
                  (current ?? []).map((row) => (row.id === updated.id ? updated : row)),
                )
              }
              onRemove={(id) =>
                setItems((current) => (current ?? []).filter((row) => row.id !== id))
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}
