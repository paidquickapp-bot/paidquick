// @polsia:framework-owned - DO NOT EDIT. Code installed by polsia/modules/pdf@0.1.1. Drift = commit rejected.
//
// Server-only PDF renderer. Lays out a validated DocumentSpec into a single
// (paginating as needed) PDF using the pure-JS `pdf-lib` library — no native
// deps, serverless-safe. No secrets, no env, no network: rendering is local.
// Money fields are integer cents and are formatted to currency at render time.

import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from 'pdf-lib';
import type { DocumentSpec } from '@/lib/pdf/schema';

const PAGE_WIDTH = 595.28; // A4 portrait, points
const PAGE_HEIGHT = 841.89;
const MARGIN = 56;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const TEXT = rgb(0.1, 0.1, 0.12);
const MUTED = rgb(0.42, 0.45, 0.5);
const RULE = rgb(0.82, 0.84, 0.88);
const ZEBRA = rgb(0.96, 0.97, 0.98);

// Column layout for the line-item table (x offsets from the left margin).
const COL_DESCRIPTION = 0;
const COL_QTY = CONTENT_WIDTH * 0.56;
const COL_UNIT = CONTENT_WIDTH * 0.72;
const COL_AMOUNT_RIGHT = CONTENT_WIDTH; // right-aligned edge

function formatCents(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100);
  const frac = (abs % 100).toString().padStart(2, '0');
  const grouped = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}$${grouped}.${frac}`;
}

export class UnsupportedPdfCharacterError extends Error {
  readonly codePoint: string;

  constructor(codePoint: number) {
    const label = `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`;
    super(`The PDF font does not support character ${label}.`);
    this.name = 'UnsupportedPdfCharacterError';
    this.codePoint = label;
  }
}

const characterSets = new WeakMap<PDFFont, Set<number>>();
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function normalizeText(text: string): string {
  return text.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
}

// Custom fonts otherwise render unsupported glyphs as empty boxes. Refuse an
// incomplete document instead of silently deleting the caller's content.
function widthOf(font: PDFFont, text: string, size: number): number {
  let supported = characterSets.get(font);
  if (!supported) {
    supported = new Set(font.getCharacterSet());
    characterSets.set(font, supported);
  }
  for (const character of text) {
    const codePoint = character.codePointAt(0);
    if (codePoint !== undefined && !supported.has(codePoint)) {
      throw new UnsupportedPdfCharacterError(codePoint);
    }
  }
  return font.widthOfTextAtSize(text, size);
}

// Preserve explicit paragraph boundaries, including blank lines. Long tokens
// (including Japanese text without spaces) wrap at grapheme boundaries.
function wrap(font: PDFFont, text: string, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of normalizeText(text).split('\n')) {
    let current = '';
    for (const word of paragraph.split(/ +/).filter(Boolean)) {
      const candidate = current ? `${current} ${word}` : word;
      if (widthOf(font, candidate, size) <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) lines.push(current);
      current = '';
      for (const { segment } of graphemes.segment(word)) {
        if (current && widthOf(font, current + segment, size) > maxWidth) {
          lines.push(current);
          current = '';
        }
        current += segment;
      }
    }
    lines.push(current);
  }
  return lines;
}

interface RenderCursor {
  page: PDFPage;
  y: number;
}

export async function renderDocumentPdf(spec: DocumentSpec): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  let font = await doc.embedFont(StandardFonts.Helvetica);
  let bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const text = normalizeText(
    [
      spec.title,
      spec.subtitle,
      spec.notes,
      spec.footer,
      ...(spec.meta ?? []).flatMap((row) => [row.label, row.value]),
      ...(spec.lineItems ?? []).map((item) => item.description),
    ]
      .filter((value) => value !== undefined)
      .join('\n'),
  );
  const standardCharacters = new Set(font.getCharacterSet());
  if (
    Array.from(text).some(
      (character) => character !== '\n' && !standardCharacters.has(character.codePointAt(0) ?? 0),
    )
  ) {
    doc.registerFontkit(fontkit);
    // Static local paths are traced into Next's standalone output. No runtime
    // download or dependency on fonts installed on the host machine. Ordinary
    // Latin invoices retain Helvetica and avoid loading the Japanese fonts.
    const [regularBytes, boldBytes] = await Promise.all([
      readFile(
        join(
          process.cwd(),
          'node_modules/@expo-google-fonts/noto-sans-jp/400Regular/NotoSansJP_400Regular.ttf',
        ),
      ),
      readFile(
        join(
          process.cwd(),
          'node_modules/@expo-google-fonts/noto-sans-jp/700Bold/NotoSansJP_700Bold.ttf',
        ),
      ),
    ]);
    // The pinned fontkit's subsets lose glyph outlines for these fonts even
    // though extracted text is correct. Embed complete TrueType fonts; the
    // raster regression test checks that every sample glyph is actually visible.
    // Keep the font's default glyphs: localized substitutions are absent from
    // pdf-lib's full-font Unicode map (e.g. digits in mixed Japanese text).
    [font, bold] = await Promise.all([
      doc.embedFont(regularBytes, { features: { locl: false } }),
      doc.embedFont(boldBytes, { features: { locl: false } }),
    ]);
  }

  let page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const cursor: RenderCursor = { page, y: PAGE_HEIGHT - MARGIN };

  // Reserve vertical room; add a new page when the cursor would run past the
  // bottom margin so long invoices keep flowing.
  const ensureSpace = (needed: number) => {
    if (cursor.y - needed < MARGIN) {
      page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      cursor.page = page;
      cursor.y = PAGE_HEIGHT - MARGIN;
    }
  };

  const drawText = (
    text: string,
    opts: { x?: number; size?: number; font?: PDFFont; color?: typeof TEXT; rightX?: number } = {},
  ) => {
    const f = opts.font ?? font;
    const size = opts.size ?? 11;
    const clean = normalizeText(text);
    const width = widthOf(f, clean, size);
    const x = opts.rightX !== undefined ? MARGIN + opts.rightX - width : MARGIN + (opts.x ?? 0);
    cursor.page.drawText(clean, { x, y: cursor.y, size, font: f, color: opts.color ?? TEXT });
  };

  // --- Header: title + optional subtitle ---
  for (const line of wrap(bold, spec.title, 22, CONTENT_WIDTH)) {
    ensureSpace(30);
    drawText(line, { size: 22, font: bold });
    cursor.y -= 28;
  }

  if (spec.subtitle) {
    for (const line of wrap(font, spec.subtitle, 12, CONTENT_WIDTH)) {
      ensureSpace(18);
      drawText(line, { size: 12, color: MUTED });
      cursor.y -= 16;
    }
  }
  cursor.y -= 8;

  // --- Meta rows (label / value) ---
  if (spec.meta && spec.meta.length > 0) {
    const labelWidth = Math.min(
      160,
      Math.max(
        ...spec.meta.flatMap((row) =>
          normalizeText(`${row.label}:`)
            .split('\n')
            .map((line) => widthOf(bold, line, 10)),
        ),
      ) + 8,
    );
    for (const row of spec.meta) {
      const labels = wrap(bold, `${row.label}:`, 10, labelWidth - 8);
      const values = wrap(font, row.value, 10, CONTENT_WIDTH - labelWidth);
      for (let i = 0; i < Math.max(labels.length, values.length); i++) {
        ensureSpace(16);
        drawText(labels[i] ?? '', { size: 10, font: bold, color: MUTED });
        drawText(values[i] ?? '', { x: labelWidth, size: 10 });
        cursor.y -= 14;
      }
      cursor.y -= 2;
    }
    cursor.y -= 8;
  }

  // --- Line-item table ---
  if (spec.lineItems && spec.lineItems.length > 0) {
    ensureSpace(22);
    cursor.page.drawLine({
      start: { x: MARGIN, y: cursor.y + 14 },
      end: { x: MARGIN + CONTENT_WIDTH, y: cursor.y + 14 },
      thickness: 1,
      color: RULE,
    });
    drawText('Description', { x: COL_DESCRIPTION, size: 9, font: bold, color: MUTED });
    drawText('Qty', { x: COL_QTY, size: 9, font: bold, color: MUTED });
    drawText('Unit', { x: COL_UNIT, size: 9, font: bold, color: MUTED });
    drawText('Amount', { rightX: COL_AMOUNT_RIGHT, size: 9, font: bold, color: MUTED });
    cursor.y -= 6;
    cursor.page.drawLine({
      start: { x: MARGIN, y: cursor.y },
      end: { x: MARGIN + CONTENT_WIDTH, y: cursor.y },
      thickness: 1,
      color: RULE,
    });
    cursor.y -= 16;

    spec.lineItems.forEach((item, index) => {
      const descLines = wrap(font, item.description, 10, COL_QTY - 8);
      const rowHeight = Math.max(18, descLines.length * 13 + 5);
      ensureSpace(rowHeight);

      if (index % 2 === 1) {
        cursor.page.drawRectangle({
          x: MARGIN - 6,
          y: cursor.y - (rowHeight - 13),
          width: CONTENT_WIDTH + 12,
          height: rowHeight,
          color: ZEBRA,
        });
      }

      const amountCents = item.quantity * item.unitAmountCents;
      const rowTop = cursor.y;
      descLines.forEach((line, i) => {
        cursor.y = rowTop - i * 13;
        drawText(line, { x: COL_DESCRIPTION, size: 10 });
      });
      cursor.y = rowTop;
      drawText(String(item.quantity), { x: COL_QTY, size: 10 });
      drawText(formatCents(item.unitAmountCents), { x: COL_UNIT, size: 10 });
      drawText(formatCents(amountCents), { rightX: COL_AMOUNT_RIGHT, size: 10 });
      cursor.y = rowTop - rowHeight;
    });

    cursor.page.drawLine({
      start: { x: MARGIN, y: cursor.y + 6 },
      end: { x: MARGIN + CONTENT_WIDTH, y: cursor.y + 6 },
      thickness: 1,
      color: RULE,
    });
    cursor.y -= 8;
  }

  // --- Total ---
  if (typeof spec.totalCents === 'number') {
    ensureSpace(24);
    drawText('Total', { rightX: COL_UNIT + 40, size: 12, font: bold });
    drawText(formatCents(spec.totalCents), { rightX: COL_AMOUNT_RIGHT, size: 12, font: bold });
    cursor.y -= 24;
  }

  // --- Notes ---
  if (spec.notes) {
    cursor.y -= 8;
    for (const line of wrap(font, spec.notes, 10, CONTENT_WIDTH)) {
      ensureSpace(15);
      drawText(line, { size: 10, color: MUTED });
      cursor.y -= 14;
    }
  }

  // --- Footer (bottom of the last page) ---
  if (spec.footer) {
    const footerLines = wrap(font, spec.footer, 9, CONTENT_WIDTH);
    ensureSpace(footerLines.length * 12 + 8);
    let footerY = MARGIN - 8;
    for (const line of [...footerLines].reverse()) {
      cursor.page.drawText(line, {
        x: MARGIN,
        y: footerY,
        size: 9,
        font,
        color: MUTED,
      });
      footerY += 12;
    }
  }

  return doc.save();
}
