// @polsia:user-owned — appends Pro job photos and attached PDFs (permits, receipts) to the end of
// an invoice or estimate PDF: a "Job photos" page grid with labels and captions, a list of the
// attached files, then the attached PDFs' own pages.
import 'server-only';

import { PDFDocument, type PDFFont, type PDFImage, rgb, StandardFonts } from 'pdf-lib';
import { getSpacesObject } from '@/lib/business/expense-receipts';
import type { JobAttachment } from '@/lib/contracts/job-attachments';

const PAGE_W = 612; // US Letter, same as the invoice renderer
const PAGE_H = 792;
const MARGIN = 48;
const GAP = 16;
const INK = rgb(0.043, 0.106, 0.2);
const MUTED = rgb(0.38, 0.42, 0.48);
const RULE = rgb(0.86, 0.88, 0.9);
const FETCH_TIMEOUT_MS = 8000;
const MAX_PAGES_PER_FILE = 25;

const COPY = {
  en: {
    photos: 'Job photos',
    files: 'Attachments',
    before: 'Before',
    after: 'After',
    attached: 'Attached below',
    unavailable: 'Could not be added to this PDF. Open it from the online link.',
    continued: '(continued)',
  },
  es: {
    photos: 'Fotos del trabajo',
    files: 'Archivos adjuntos',
    before: 'Antes',
    after: 'Después',
    attached: 'Adjunto abajo',
    unavailable: 'No se pudo agregar a este PDF. Ábrelo desde el enlace en línea.',
    continued: '(continuación)',
  },
} as const;

async function fetchBytes(url: string): Promise<Uint8Array | null> {
  if (!/^https:\/\//i.test(url)) return null;
  // Private objects are served by our own /api/storage proxy: read them straight from Spaces.
  const proxied = /\/api\/storage\/(.+)$/.exec(new URL(url).pathname);
  if (proxied?.[1]) {
    const object = await getSpacesObject(decodeURIComponent(proxied[1]));
    return object ? new Uint8Array(await object.arrayBuffer()) : null;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (!response.ok) return null;
    return new Uint8Array(await response.arrayBuffer());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Standard fonts only cover WinAnsi; anything else (emoji, etc.) is dropped, never fatal. */
function safeText(font: PDFFont, text: string): string {
  let out = '';
  for (const char of text.normalize('NFC').replace(/[\r\n\t]+/g, ' ')) {
    try {
      font.encodeText(char);
      out += char;
    } catch {
      // skip unsupported character
    }
  }
  return out.trim();
}

function wrap(font: PDFFont, text: string, size: number, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = word;
    if (lines.length === maxLines) break;
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

async function embedImage(doc: PDFDocument, bytes: Uint8Array): Promise<PDFImage | null> {
  try {
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
    return isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
  } catch {
    return null;
  }
}

/**
 * Returns the PDF with the attachments added at the end, or the original bytes when there is
 * nothing to add. A photo or file that cannot be fetched or read is skipped, never fatal.
 */
export async function appendJobAttachmentsToPdf(
  pdfBytes: Uint8Array,
  attachments: JobAttachment[],
  language: 'en' | 'es' = 'en',
): Promise<Uint8Array> {
  if (attachments.length === 0) return pdfBytes;
  const text = COPY[language];
  try {
    const doc = await PDFDocument.load(pdfBytes);
    const regular = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);

    const photos = attachments.filter((item) => item.kind === 'photo');
    const files = attachments.filter((item) => item.kind === 'file');

    const [photoBytes, fileBytes] = await Promise.all([
      Promise.all(photos.map((photo) => fetchBytes(photo.url))),
      Promise.all(files.map((file) => fetchBytes(file.url))),
    ]);

    let page = doc.addPage([PAGE_W, PAGE_H]);
    let y = PAGE_H - MARGIN;
    const heading = (title: string) => {
      page.drawText(safeText(bold, title), {
        x: MARGIN,
        y: y - 18,
        size: 18,
        font: bold,
        color: INK,
      });
      y -= 30;
      page.drawLine({
        start: { x: MARGIN, y },
        end: { x: PAGE_W - MARGIN, y },
        thickness: 1,
        color: RULE,
      });
      y -= GAP;
    };

    // --- photo grid: two per row -------------------------------------------------------
    const embedded: Array<{ photo: JobAttachment; image: PDFImage }> = [];
    for (const [index, photo] of photos.entries()) {
      const bytes = photoBytes[index];
      const image = bytes ? await embedImage(doc, bytes) : null;
      if (image) embedded.push({ photo, image });
    }
    if (embedded.length > 0) {
      heading(text.photos);
      const cellW = (PAGE_W - MARGIN * 2 - GAP) / 2;
      const imageH = 210;
      const captionSize = 9.5;
      const rowH = imageH + 46;
      for (let i = 0; i < embedded.length; i += 2) {
        if (y - rowH < MARGIN) {
          page = doc.addPage([PAGE_W, PAGE_H]);
          y = PAGE_H - MARGIN;
          heading(`${text.photos} ${text.continued}`);
        }
        for (const [column, entry] of embedded.slice(i, i + 2).entries()) {
          const x = MARGIN + column * (cellW + GAP);
          const scale = Math.min(cellW / entry.image.width, imageH / entry.image.height);
          const w = entry.image.width * scale;
          const h = entry.image.height * scale;
          page.drawRectangle({
            x,
            y: y - imageH,
            width: cellW,
            height: imageH,
            color: rgb(0.96, 0.96, 0.95),
          });
          page.drawImage(entry.image, {
            x: x + (cellW - w) / 2,
            y: y - imageH + (imageH - h) / 2,
            width: w,
            height: h,
          });
          let textY = y - imageH - 14;
          const label = entry.photo.label ? text[entry.photo.label] : null;
          if (label) {
            page.drawText(safeText(bold, label), {
              x,
              y: textY,
              size: captionSize,
              font: bold,
              color: INK,
            });
            textY -= 12;
          }
          if (entry.photo.caption) {
            const lines = wrap(
              regular,
              safeText(regular, entry.photo.caption),
              captionSize,
              cellW,
              label ? 2 : 3,
            );
            for (const line of lines) {
              page.drawText(line, { x, y: textY, size: captionSize, font: regular, color: MUTED });
              textY -= 12;
            }
          }
        }
        y -= rowH;
      }
    }

    // --- list of attached files --------------------------------------------------------
    const loaded: Array<{ file: JobAttachment; source: PDFDocument | null }> = [];
    for (const [index, file] of files.entries()) {
      const bytes = fileBytes[index];
      let source: PDFDocument | null = null;
      if (bytes) {
        try {
          source = await PDFDocument.load(bytes, { ignoreEncryption: true });
        } catch {
          source = null;
        }
      }
      loaded.push({ file, source });
    }
    if (loaded.length > 0) {
      const needed = 50 + loaded.length * 34;
      if (embedded.length > 0 && y - needed < MARGIN) {
        page = doc.addPage([PAGE_W, PAGE_H]);
        y = PAGE_H - MARGIN;
      } else if (embedded.length > 0) {
        y -= GAP;
      }
      heading(text.files);
      for (const { file, source } of loaded) {
        if (y - 34 < MARGIN) {
          page = doc.addPage([PAGE_W, PAGE_H]);
          y = PAGE_H - MARGIN;
          heading(`${text.files} ${text.continued}`);
        }
        const name = safeText(bold, file.caption || file.fileName || 'Attachment');
        page.drawText(name.slice(0, 90), {
          x: MARGIN,
          y: y - 11,
          size: 11,
          font: bold,
          color: INK,
        });
        const detail = source ? text.attached : text.unavailable;
        page.drawText(safeText(regular, detail), {
          x: MARGIN,
          y: y - 25,
          size: 9,
          font: regular,
          color: MUTED,
        });
        y -= 34;
      }
    }

    if (embedded.length === 0 && loaded.length === 0) return pdfBytes;

    // --- the attached PDFs' own pages --------------------------------------------------
    for (const { source } of loaded) {
      if (!source) continue;
      try {
        const indices = source.getPageIndices().slice(0, MAX_PAGES_PER_FILE);
        const pages = await doc.copyPages(source, indices);
        for (const copied of pages) doc.addPage(copied);
      } catch {
        // An unreadable file stays listed with the online-link note.
      }
    }

    return await doc.save();
  } catch {
    return pdfBytes;
  }
}
