// @polsia:user-owned — Pro owner control: attach up to 4 before/after job photos to an invoice.
'use client';

import { Camera, ImagePlus, LoaderCircle, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { apiFetch } from '@/lib/api-client';
import { prepareJobPhoto } from '@/lib/business/job-photo-image';
import {
  type JobPhoto,
  type JobPhotoLabel,
  jobPhotoListResponseSchema,
  jobPhotoSchema,
  MAX_JOB_PHOTOS,
} from '@/lib/contracts/invoice-job-photos';

const uploadResponseSchema = z.object({ item: jobPhotoSchema });

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.cause && typeof error.cause === 'object') {
    const cause = error.cause as { error?: unknown };
    if (typeof cause.error === 'string') return cause.error;
  }
  return fallback;
}

const labelOptions: Array<{ value: JobPhotoLabel | 'none'; label: string }> = [
  { value: 'before', label: 'Before' },
  { value: 'after', label: 'After' },
  { value: 'none', label: 'No label' },
];

export function InvoiceJobPhotosDialog({
  invoiceId,
  invoiceNumber,
  photoCount = 0,
}: {
  invoiceId: string;
  invoiceNumber: string;
  /** Count from the dashboard list, shown until the dialog loads the real list. */
  photoCount?: number;
}) {
  const inputId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [photos, setPhotos] = useState<JobPhoto[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [nextLabel, setNextLabel] = useState<JobPhotoLabel | 'none'>('before');
  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const response = await apiFetch(`/api/invoices/${encodeURIComponent(invoiceId)}/photos`, {
        schema: jobPhotoListResponseSchema,
      });
      setPhotos(response.items);
    } catch (error) {
      setLoadError(errorMessage(error, 'We could not load the photos for this invoice.'));
    }
  }, [invoiceId]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  async function upload(file: File) {
    setBusy(true);
    try {
      const photo = await prepareJobPhoto(file).catch(() => {
        throw new Error('This photo could not be read. Try a JPG or PNG.');
      });
      const response = await apiFetch(`/api/invoices/${encodeURIComponent(invoiceId)}/photos`, {
        method: 'POST',
        body: JSON.stringify({ photo, label: nextLabel === 'none' ? null : nextLabel }),
        schema: uploadResponseSchema,
      });
      setPhotos((current) => [...(current ?? []), response.item]);
      if (nextLabel === 'before') setNextLabel('after');
      toast.success('Photo added to the invoice');
    } catch (error) {
      toast.error(
        errorMessage(error, error instanceof Error ? error.message : 'The photo was not added.'),
      );
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  async function remove(photoId: string) {
    setRemovingId(photoId);
    try {
      await apiFetch(
        `/api/invoices/${encodeURIComponent(invoiceId)}/photos/${encodeURIComponent(photoId)}`,
        { method: 'DELETE' },
      );
      setPhotos((current) => (current ?? []).filter((photo) => photo.id !== photoId));
    } catch (error) {
      toast.error(errorMessage(error, 'The photo was not removed.'));
    } finally {
      setRemovingId(null);
    }
  }

  const count = photos?.length ?? photoCount;
  const full = count >= MAX_JOB_PHOTOS;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Camera aria-hidden="true" />
          {count > 0 ? `Photos (${count})` : 'Add photos'}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Job photos · {invoiceNumber}</DialogTitle>
          <DialogDescription>
            Add up to {MAX_JOB_PHOTOS} before/after photos. Your client sees them on the online
            invoice.
          </DialogDescription>
        </DialogHeader>

        {loadError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-destructive" role="alert">
              {loadError}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        ) : photos === null ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> Loading
            photos…
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3">
            {photos.map((photo, index) => (
              <li
                key={photo.id}
                className="relative overflow-hidden rounded-xl border bg-muted"
                style={{ aspectRatio: '4 / 3' }}
              >
                {/* biome-ignore lint/performance/noImgElement: remote Spaces URLs are not in next/image remotePatterns. */}
                <img
                  src={photo.url}
                  alt={`Job ${index + 1}${photo.label ? ` (${photo.label})` : ''}`}
                  className="size-full object-cover"
                  loading="lazy"
                />
                {photo.label ? (
                  <span className="absolute top-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-xs font-semibold text-white capitalize">
                    {photo.label}
                  </span>
                ) : null}
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="absolute top-2 right-2 size-8"
                  aria-label={`Remove job photo ${index + 1}`}
                  disabled={removingId === photo.id}
                  onClick={() => void remove(photo.id)}
                >
                  {removingId === photo.id ? (
                    <LoaderCircle className="animate-spin motion-reduce:animate-none" />
                  ) : (
                    <Trash2 aria-hidden="true" />
                  )}
                </Button>
              </li>
            ))}
            {photos.length === 0 ? (
              <li className="col-span-2 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                No photos yet. A before and an after shot help clients see the work they are paying
                for.
              </li>
            ) : null}
          </ul>
        )}

        {photos !== null && !loadError ? (
          full ? (
            <p className="text-sm text-muted-foreground">
              This invoice has {MAX_JOB_PHOTOS} photos. Remove one to add another.
            </p>
          ) : (
            <div className="grid gap-3">
              <fieldset className="flex flex-wrap items-center gap-2">
                <legend className="mb-2 text-sm font-medium">Label for the next photo</legend>
                {labelOptions.map((option) => (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={nextLabel === option.value ? 'default' : 'outline'}
                    aria-pressed={nextLabel === option.value}
                    onClick={() => setNextLabel(option.value)}
                  >
                    {option.label}
                  </Button>
                ))}
              </fieldset>
              <input
                ref={fileInput}
                id={inputId}
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={busy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void upload(file);
                }}
              />
              <Button asChild type="button" disabled={busy}>
                <label htmlFor={inputId} className="cursor-pointer">
                  {busy ? (
                    <LoaderCircle className="animate-spin motion-reduce:animate-none" />
                  ) : (
                    <ImagePlus aria-hidden="true" />
                  )}
                  {busy ? 'Adding photo…' : 'Take or choose a photo'}
                </label>
              </Button>
            </div>
          )
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
