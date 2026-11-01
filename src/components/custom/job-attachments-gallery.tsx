// @polsia:user-owned — client-facing job photos (with before/after labels and captions) and
// attached files (permits, receipts) on hosted invoices and estimates.
import { FileText } from 'lucide-react';
import type { JobAttachment } from '@/lib/contracts/job-attachments';

const COPY = {
  en: {
    photos: 'Job photos',
    files: 'Attachments',
    before: 'Before',
    after: 'After',
    open: 'Open',
    pdf: 'PDF',
  },
  es: {
    photos: 'Fotos del trabajo',
    files: 'Archivos adjuntos',
    before: 'Antes',
    after: 'Después',
    open: 'Abrir',
    pdf: 'PDF',
  },
} as const;

export function formatAttachmentSize(bytes: number | null): string | null {
  if (!bytes || bytes <= 0) return null;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function JobAttachmentsGallery({
  attachments,
  language,
}: {
  attachments: JobAttachment[];
  language: 'en' | 'es';
}) {
  const text = COPY[language];
  const photos = attachments.filter((item) => item.kind === 'photo');
  const files = attachments.filter((item) => item.kind === 'file');
  if (photos.length === 0 && files.length === 0) return null;

  return (
    <div className="mt-6 grid gap-5 border-t border-border pt-5">
      {photos.length > 0 ? (
        <section aria-labelledby="job-photos-heading">
          <h3
            id="job-photos-heading"
            className="text-xs font-semibold uppercase tracking-[0.08em] text-foreground"
          >
            {text.photos}
          </h3>
          <ul className="mt-3 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3">
            {photos.map((photo, index) => {
              const label = photo.label ? text[photo.label] : null;
              const alt = [label, photo.caption].filter(Boolean).join(': ');
              return (
                <li key={photo.id} className="grid content-start gap-1.5">
                  <a
                    href={photo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative block aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted"
                  >
                    {/* biome-ignore lint/performance/noImgElement: remote Spaces URLs are not in next/image remotePatterns. */}
                    <img
                      src={photo.url}
                      alt={alt || `${text.photos} ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover"
                    />
                    {label ? (
                      <span className="absolute left-2 top-2 rounded-full bg-[rgb(11_27_51/0.78)] px-2 py-0.5 text-[0.7rem] font-bold tracking-wide text-white">
                        {label}
                      </span>
                    ) : null}
                  </a>
                  {photo.caption ? (
                    <p className="text-xs leading-5 text-muted-foreground">{photo.caption}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {files.length > 0 ? (
        <section aria-labelledby="job-files-heading">
          <h3
            id="job-files-heading"
            className="text-xs font-semibold uppercase tracking-[0.08em] text-foreground"
          >
            {text.files}
          </h3>
          <ul className="mt-3 grid list-none gap-2 p-0">
            {files.map((file) => {
              const size = formatAttachmentSize(file.sizeBytes);
              return (
                <li key={file.id}>
                  <a
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-12 items-center gap-3 rounded-xl border border-border bg-card px-3 py-2 text-sm transition-colors hover:bg-accent"
                  >
                    <FileText aria-hidden="true" className="size-5 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-foreground">
                        {file.caption || file.fileName || text.pdf}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {[file.caption ? file.fileName : null, text.pdf, size]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-primary">{text.open}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
