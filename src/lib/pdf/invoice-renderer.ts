// @polsia:user-owned — designed invoice/estimate PDF templates (pdf-lib, US Letter).
//
// Documents that carry a valid structured `layout` block render with one of the
// PaidQuick templates (classic, modern, minimal, bold, contractor). Anything
// else (older stored snapshots, receipts, arbitrary documents) falls back to
// the framework's generic renderDocumentPdf. Like the generic renderer, Latin
// documents use the standard PDF fonts and anything else switches to the
// bundled Noto Sans JP fonts; unsupported characters raise
// UnsupportedPdfCharacterError instead of silently printing empty boxes.

import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import fontkit from '@pdf-lib/fontkit';
import {
  degrees,
  PDFDocument,
  type PDFFont,
  type PDFImage,
  type PDFPage,
  type RGB,
  rgb,
  StandardFonts,
} from 'pdf-lib';
import {
  localizedInvoicePaymentTerms,
  localizedPaymentInstructionText,
  localizedPaymentMethodLabel,
} from '@/lib/business/document-language';
import {
  accentTextOnWhite,
  defaultTemplateAccent,
  hexToRgb,
  INK_HEX,
  type InvoiceTemplateId,
  mixHex,
  readableTextOn,
  relativeLuminance,
} from '@/lib/business/invoice-templates';
import { renderDocumentPdf, UnsupportedPdfCharacterError } from '@/lib/pdf/client';
import {
  formatLayoutDate,
  formatLayoutMoney,
  formatLayoutQuantity,
  formatTaxRate,
  type InvoiceLayout,
  type InvoiceLayoutCopy,
  invoiceLayoutCopy,
  layoutAccent,
  localizeAdjustmentLabel,
  readInvoiceLayout,
} from '@/lib/pdf/invoice-layout';
import type { DocumentSpec } from '@/lib/pdf/schema';

export { UnsupportedPdfCharacterError };

const PAGE_W = 612; // US Letter, points
const PAGE_H = 792;

/** Renders invoices/estimates with their designed template, or the generic layout for old snapshots. */
export async function renderInvoicePdf(spec: DocumentSpec): Promise<Uint8Array> {
  const layout = readInvoiceLayout(spec);
  if (!layout) return renderDocumentPdf(spec);
  return renderInvoiceLayoutPdf({ ...spec, layout });
}

// ---------------------------------------------------------------------------
// Text helpers (mirrors the generic renderer's wrapping and glyph checks)
// ---------------------------------------------------------------------------

const characterSets = new WeakMap<PDFFont, Set<number>>();
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function normalizeText(text: string): string {
  return text.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
}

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

/** Shortens a single line with an ellipsis so it fits the given width. */
function fitText(font: PDFFont, text: string, size: number, maxWidth: number): string {
  const clean = normalizeText(text).replace(/\n/g, ' ');
  if (widthOf(font, clean, size) <= maxWidth) return clean;
  let out = '';
  for (const { segment } of graphemes.segment(clean)) {
    if (widthOf(font, `${out + segment}…`, size) > maxWidth) break;
    out += segment;
  }
  return `${out.trimEnd()}…`;
}

function color(hex: string): RGB {
  const [r, g, b] = hexToRgb(hex);
  return rgb(r, g, b);
}

function contrast(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

interface Fonts {
  regular: PDFFont;
  bold: PDFFont;
  display: PDFFont;
  displayBold: PDFFont;
}

async function embedFonts(doc: PDFDocument, text: string, serifDisplay: boolean): Promise<Fonts> {
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const standard = new Set(regular.getCharacterSet());
  const needsFallback = Array.from(text).some(
    (character) => character !== '\n' && !standard.has(character.codePointAt(0) ?? 0),
  );
  if (!needsFallback) {
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    return {
      regular,
      bold,
      display: serifDisplay ? await doc.embedFont(StandardFonts.TimesRoman) : regular,
      displayBold: serifDisplay ? await doc.embedFont(StandardFonts.TimesRomanBold) : bold,
    };
  }
  doc.registerFontkit(fontkit);
  // Same bundled fonts and embedding options as the generic renderer.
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
  const [noto, notoBold] = await Promise.all([
    doc.embedFont(regularBytes, { features: { locl: false } }),
    doc.embedFont(boldBytes, { features: { locl: false } }),
  ]);
  return { regular: noto, bold: notoBold, display: noto, displayBold: notoBold };
}

async function embedLogo(doc: PDFDocument, dataUrl: string | undefined): Promise<PDFImage | null> {
  if (!dataUrl) return null;
  const match = /^data:image\/(png|jpeg);base64,(.+)$/.exec(dataUrl);
  if (!match?.[2]) return null;
  try {
    const bytes = Buffer.from(match[2], 'base64');
    return match[1] === 'png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
  } catch {
    // A corrupt logo must not block the invoice.
    return null;
  }
}

function fitBox(image: PDFImage, maxW: number, maxH: number) {
  const scale = Math.min(maxW / image.width, maxH / image.height, 1.5);
  return { width: image.width * scale, height: image.height * scale };
}

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

interface Theme {
  template: InvoiceTemplateId;
  accent: string;
  onAccent: string;
  accentText: string;
  ink: string;
  muted: string;
  rule: string;
  tint: string;
  zebra: string;
  tableHeaderFill: string;
  tableHeaderText: string;
  balanceFill: string;
  balanceText: string;
  dark: string;
  left: number;
  right: number;
}

const CONTRACTOR_DARK = '#111827';
const MINIMAL_INK = '#1F2937';
const BOLD_SIDEBAR = 76;

function buildTheme(layout: InvoiceLayout): Theme {
  const template = layout.template;
  const accent = layoutAccent(layout, defaultTemplateAccent(template));
  const onAccent = readableTextOn(accent);
  const accentText = accentTextOnWhite(accent);
  const base = {
    template,
    accent,
    onAccent,
    accentText,
    ink: '#1A202C',
    muted: '#5B6472',
    rule: '#D9DEE5',
    tint: mixHex(accent, '#FFFFFF', 0.92),
    zebra: mixHex(accent, '#FFFFFF', 0.95),
    tableHeaderFill: accent,
    tableHeaderText: onAccent,
    balanceFill: accent,
    balanceText: onAccent,
    dark: CONTRACTOR_DARK,
    left: 48,
    right: PAGE_W - 48,
  };
  switch (template) {
    case 'minimal':
      return {
        ...base,
        ink: '#222831',
        tint: '#F6F7F8',
        zebra: '#F8F9FA',
        tableHeaderFill: MINIMAL_INK,
        tableHeaderText: '#FFFFFF',
        left: 56,
        right: PAGE_W - 56,
      };
    case 'bold':
      return { ...base, left: BOLD_SIDEBAR + 32, right: PAGE_W - 40, zebra: '#F5F6F8' };
    case 'contractor':
      return { ...base, zebra: '#F3F4F6', tint: '#F3F4F6', left: 40, right: PAGE_W - 40 };
    default:
      return base;
  }
}

// ---------------------------------------------------------------------------
// Renderer
// ---------------------------------------------------------------------------

interface MetaRow {
  label: string;
  value: string;
}

export async function renderInvoiceLayoutPdf(
  spec: DocumentSpec & { layout: InvoiceLayout },
): Promise<Uint8Array> {
  const layout = spec.layout;
  const language = layout.language;
  const copy: InvoiceLayoutCopy = invoiceLayoutCopy(layout.kind, language);
  const theme = buildTheme(layout);
  const money = (cents: number) => formatLayoutMoney(cents, layout.currency);
  const date = (value: string) => (value ? formatLayoutDate(value, language) : '—');
  const L = theme.left;
  const R = theme.right;
  const CW = R - L;

  const paymentInstructions = layout.paymentInstructions.map((item) => ({
    label: localizedPaymentMethodLabel(item.label, language),
    value: item.value,
    detail: item.detail ? localizedPaymentInstructionText(item.detail, language) : '',
  }));
  const notes = layout.notes
    .split('\n')
    .map((line) => localizedPaymentInstructionText(line, language))
    .join('\n')
    .trim();
  const terms = layout.paymentTerms
    ? localizedInvoicePaymentTerms(layout.paymentTerms, language)
    : '';
  const metaRows: MetaRow[] = [
    { label: copy.number, value: layout.number },
    { label: copy.issueDate, value: date(layout.issueDate) },
    { label: copy.dueDate, value: date(layout.dueDate) },
    ...(terms ? [{ label: copy.terms, value: terms }] : []),
  ];
  const footerText = spec.footer?.trim() ?? '';

  const doc = await PDFDocument.create();
  doc.setTitle(`${copy.title} ${layout.number}`);
  doc.setProducer('PaidQuick');
  doc.setCreator('PaidQuick');
  const allText = [
    ...Object.values(copy).filter((value): value is string => typeof value === 'string'),
    copy.page(1, 1),
    layout.business.name,
    layout.business.contact,
    layout.business.address,
    layout.client.name,
    layout.client.contact,
    layout.client.address,
    layout.number,
    terms,
    notes,
    footerText,
    ...metaRows.flatMap((row) => [row.label, row.value]),
    ...layout.lineItems.map((item) => item.description),
    ...layout.adjustments.map((item) => localizeAdjustmentLabel(item.label, language)),
    ...paymentInstructions.flatMap((item) => [item.label, item.value, item.detail]),
    money(0),
    '—…·#',
  ].join('\n');
  const fonts = await embedFonts(doc, normalizeText(allText), theme.template === 'minimal');
  const logo = await embedLogo(doc, layout.logoDataUrl);

  let page!: PDFPage;
  let y = 0;
  const pages: PDFPage[] = [];

  // Footer geometry is fixed per document so every page reserves the same space.
  const footerLines = footerText ? wrap(fonts.regular, footerText, 7.5, CW - 96) : [];
  const footerH = Math.max(36, footerLines.length * 9.5 + 22);
  const bottomLimit = footerH + 22;

  // --- primitive drawing helpers -------------------------------------------
  const text = (
    value: string,
    x: number,
    baseline: number,
    size: number,
    font: PDFFont,
    hex: string,
    align: 'left' | 'right' | 'center' = 'left',
  ) => {
    const clean = normalizeText(value);
    if (!clean) return;
    const width = widthOf(font, clean, size);
    const drawX = align === 'right' ? x - width : align === 'center' ? x - width / 2 : x;
    page.drawText(clean, { x: drawX, y: baseline, size, font, color: color(hex) });
  };
  const rect = (x: number, yBottom: number, width: number, height: number, hex: string) => {
    page.drawRectangle({ x, y: yBottom, width, height, color: color(hex) });
  };
  const strokeRect = (
    x: number,
    yBottom: number,
    width: number,
    height: number,
    hex: string,
    thickness = 1,
  ) => {
    page.drawRectangle({
      x,
      y: yBottom,
      width,
      height,
      borderColor: color(hex),
      borderWidth: thickness,
    });
  };
  const line = (x1: number, y1: number, x2: number, y2: number, hex: string, thickness = 1) => {
    page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness, color: color(hex) });
  };
  const roundRect = (
    x: number,
    yTop: number,
    width: number,
    height: number,
    radius: number,
    hex: string,
  ) => {
    const r = Math.min(radius, width / 2, height / 2);
    const path = `M ${r} 0 H ${width - r} Q ${width} 0 ${width} ${r} V ${height - r} Q ${width} ${height} ${width - r} ${height} H ${r} Q 0 ${height} 0 ${height - r} V ${r} Q 0 0 ${r} 0 Z`;
    page.drawSvgPath(path, { x, y: yTop, color: color(hex), borderWidth: 0 });
  };
  const drawLogo = (x: number, yTop: number, maxW: number, maxH: number) => {
    if (!logo) return { width: 0, height: 0 };
    const size = fitBox(logo, maxW, maxH);
    page.drawImage(logo, { x, y: yTop - size.height, width: size.width, height: size.height });
    return size;
  };
  const hazardStripe = (yBottom: number, height: number) => {
    rect(0, yBottom, PAGE_W, height, theme.accent);
    for (let x = -height; x < PAGE_W + height; x += 18) {
      page.drawSvgPath(
        `M ${x} 0 L ${x + 9} 0 L ${x + 9 - height} ${height} L ${x - height} ${height} Z`,
        {
          x: 0,
          y: yBottom + height,
          color: color(theme.dark),
          borderWidth: 0,
        },
      );
    }
  };

  /** Wrapped paragraph lines for a party/contact block. */
  const partyLines = (party: InvoiceLayout['business'], width: number) => {
    const out: { text: string; font: PDFFont; size: number; hex: string; lead: number }[] = [];
    for (const nameLine of wrap(fonts.bold, party.name || '—', 10.5, width)) {
      out.push({ text: nameLine, font: fonts.bold, size: 10.5, hex: theme.ink, lead: 13.5 });
    }
    for (const detail of [party.contact, party.address]) {
      if (!detail.trim()) continue;
      for (const part of detail.split(/\s*\|\s*|\n/).filter((value) => value.trim())) {
        for (const wrapped of wrap(fonts.regular, part.trim(), 9, width)) {
          out.push({ text: wrapped, font: fonts.regular, size: 9, hex: theme.muted, lead: 12 });
        }
      }
    }
    return out;
  };

  const sectionLabel = (value: string, x: number, baseline: number, hex = theme.accentText) => {
    text(value.toUpperCase(), x, baseline, 7.5, fonts.bold, hex);
  };

  // --- page chrome -----------------------------------------------------------
  const drawPageBackground = () => {
    if (theme.template === 'bold') {
      rect(0, 0, BOLD_SIDEBAR, PAGE_H, theme.accent);
      const size = 50;
      const titleWidth = widthOf(fonts.bold, copy.title, size);
      const capHeight = size * 0.72;
      page.drawText(copy.title, {
        x: BOLD_SIDEBAR / 2 + capHeight / 2,
        y: PAGE_H - 44 - titleWidth,
        size,
        font: fonts.bold,
        color: color(theme.onAccent),
        rotate: degrees(90),
      });
      // A slim contrasting edge keeps the strip crisp on light accents.
      rect(BOLD_SIDEBAR, 0, 4, PAGE_H, mixHex(theme.accent, '#000000', 0.25));
    }
  };

  const drawContinuationHeader = (): number => {
    const label = `${copy.title} ${layout.number} · ${copy.continued}`;
    switch (theme.template) {
      case 'modern': {
        rect(0, PAGE_H - 48, PAGE_W, 48, theme.accent);
        text(label, L, PAGE_H - 29, 11, fonts.bold, theme.onAccent);
        text(
          fitText(fonts.regular, layout.business.name, 9.5, CW / 2),
          R,
          PAGE_H - 29,
          9.5,
          fonts.regular,
          theme.onAccent,
          'right',
        );
        return PAGE_H - 76;
      }
      case 'contractor': {
        rect(0, PAGE_H - 48, PAGE_W, 48, theme.dark);
        hazardStripe(PAGE_H - 54, 6);
        text(label, L, PAGE_H - 29, 11, fonts.bold, '#FFFFFF');
        text(
          fitText(fonts.regular, layout.business.name, 9.5, CW / 2),
          R,
          PAGE_H - 29,
          9.5,
          fonts.regular,
          '#D1D5DB',
          'right',
        );
        return PAGE_H - 82;
      }
      case 'minimal': {
        text(label, L, PAGE_H - 50, 11, fonts.displayBold, theme.ink);
        text(
          fitText(fonts.regular, layout.business.name, 9, CW / 2),
          R,
          PAGE_H - 50,
          9,
          fonts.regular,
          theme.muted,
          'right',
        );
        line(L, PAGE_H - 62, R, PAGE_H - 62, theme.accent, 0.75);
        return PAGE_H - 86;
      }
      case 'bold': {
        text(label, L, PAGE_H - 50, 12, fonts.bold, theme.ink);
        text(
          fitText(fonts.regular, layout.business.name, 9, CW / 2),
          R,
          PAGE_H - 50,
          9,
          fonts.regular,
          theme.muted,
          'right',
        );
        line(L, PAGE_H - 62, R, PAGE_H - 62, theme.ink, 1.5);
        return PAGE_H - 86;
      }
      default: {
        rect(0, PAGE_H - 10, PAGE_W, 10, theme.accent);
        text(label, L, PAGE_H - 44, 11, fonts.bold, theme.accentText);
        text(
          fitText(fonts.regular, layout.business.name, 9, CW / 2),
          R,
          PAGE_H - 44,
          9,
          fonts.regular,
          theme.muted,
          'right',
        );
        line(L, PAGE_H - 56, R, PAGE_H - 56, theme.rule, 0.75);
        return PAGE_H - 80;
      }
    }
  };

  // Meta rows inside a box (label left, value right). Returns the box bottom.
  const metaBox = (
    x: number,
    yTop: number,
    width: number,
    opts: { fill: string; labelHex: string; valueHex: string; bar?: string },
  ): number => {
    const rowH = 17;
    const height = metaRows.length * rowH + 14;
    rect(x, yTop - height, width, height, opts.fill);
    if (opts.bar) rect(x, yTop - height, 3, height, opts.bar);
    metaRows.forEach((row, index) => {
      const baseline = yTop - 19 - index * rowH;
      text(
        fitText(fonts.regular, row.label, 8.5, width * 0.45),
        x + 14,
        baseline,
        8.5,
        fonts.regular,
        opts.labelHex,
      );
      text(
        fitText(fonts.bold, row.value, 9.5, width * 0.55 - 24),
        x + width - 12,
        baseline,
        9.5,
        fonts.bold,
        opts.valueHex,
        'right',
      );
    });
    return yTop - height;
  };

  // Horizontal strip of meta cells. Returns the strip bottom.
  const metaStrip = (yTop: number, opts: { boxed: boolean; labelHex: string }): number => {
    const cellW = CW / metaRows.length;
    const height = opts.boxed ? 42 : 36;
    metaRows.forEach((row, index) => {
      const x = L + index * cellW;
      if (opts.boxed) {
        strokeRect(x, yTop - height, cellW, height, '#C9CED6', 1);
        rect(x, yTop - 3, cellW, 3, index === 0 ? theme.accent : theme.dark);
      } else if (index > 0) {
        line(x, yTop - 4, x, yTop - height + 4, theme.rule, 0.75);
      }
      const pad = opts.boxed || index > 0 ? 10 : 0;
      text(
        row.label.toUpperCase(),
        x + pad,
        yTop - (opts.boxed ? 17 : 13),
        7,
        fonts.bold,
        opts.labelHex,
      );
      text(
        fitText(fonts.bold, row.value, 10, cellW - pad - 8),
        x + pad,
        yTop - (opts.boxed ? 32 : 28),
        10,
        fonts.bold,
        theme.ink,
      );
    });
    return yTop - height;
  };

  // From / Bill-to blocks side by side. Returns bottom y.
  const parties = (yTop: number, style: 'plain' | 'boxed' | 'ruled'): number => {
    const gap = 24;
    const colW = (CW - gap) / 2;
    const pad = style === 'boxed' ? 12 : 0;
    const blocks = [
      { label: copy.from, party: layout.business, x: L },
      {
        label: layout.kind === 'estimate' ? copy.preparedFor : copy.billTo,
        party: layout.client,
        x: L + colW + gap,
      },
    ].map((block) => ({ ...block, lines: partyLines(block.party, colW - pad * 2) }));
    const labelH = style === 'boxed' ? 22 : 16;
    const contentH = Math.max(
      ...blocks.map((block) => block.lines.reduce((sum, item) => sum + item.lead, 0)),
    );
    const height = labelH + contentH + (style === 'boxed' ? 10 : 0);
    for (const block of blocks) {
      if (style === 'boxed') {
        strokeRect(block.x, yTop - height, colW, height, '#C9CED6', 1);
        rect(block.x, yTop - 18, colW, 18, theme.dark);
        text(
          block.label.toUpperCase(),
          block.x + pad,
          yTop - 12.5,
          7.5,
          fonts.bold,
          contrast(theme.accent, theme.dark) >= 3 ? theme.accent : '#FFFFFF',
        );
      } else {
        sectionLabel(block.label, block.x, yTop - 7);
        if (style === 'ruled')
          line(
            block.x,
            yTop - 11,
            block.x + colW,
            yTop - 11,
            theme.tint === '#F6F7F8' ? theme.rule : theme.tint,
            1,
          );
      }
      let baseline = yTop - labelH - 9;
      for (const item of block.lines) {
        text(item.text, block.x + pad, baseline, item.size, item.font, item.hex);
        baseline -= item.lead;
      }
    }
    return yTop - height;
  };

  // --- first-page headers ------------------------------------------------------
  const drawFirstHeader = (): number => {
    switch (theme.template) {
      case 'modern': {
        const bandH = logo ? 132 : 116;
        rect(0, PAGE_H - bandH, PAGE_W, bandH, theme.accent);
        const soft = mixHex(theme.onAccent, theme.accent, 0.22);
        let leftBottom = PAGE_H - 40;
        if (logo) {
          const size = fitBox(logo, 124, 46);
          roundRect(L - 8, PAGE_H - 30, size.width + 16, size.height + 14, 6, '#FFFFFF');
          drawLogo(L, PAGE_H - 37, 124, 46);
          leftBottom = PAGE_H - 44 - size.height - 8;
        }
        const nameSize = logo ? 13 : 20;
        const nameLines = wrap(fonts.bold, layout.business.name, nameSize, CW * 0.55).slice(0, 2);
        let baseline = logo ? leftBottom - nameSize : PAGE_H - 58;
        for (const nameLine of nameLines) {
          text(nameLine, L, baseline, nameSize, fonts.bold, theme.onAccent);
          baseline -= nameSize + 3;
        }
        if (!logo && layout.business.contact) {
          const contactLine = layout.business.contact
            .split(/\s*\|\s*|\n/)
            .filter(Boolean)
            .join('  ·  ');
          text(
            fitText(fonts.regular, contactLine, 9, CW * 0.55),
            L,
            baseline - 2,
            9,
            fonts.regular,
            soft,
          );
        }
        text(copy.title, R, PAGE_H - 66, 38, fonts.bold, theme.onAccent, 'right');
        text(`# ${layout.number}`, R, PAGE_H - 88, 11, fonts.regular, soft, 'right');
        const stripBottom = metaStrip(PAGE_H - bandH - 18, {
          boxed: false,
          labelHex: theme.accentText,
        });
        line(L, stripBottom - 10, R, stripBottom - 10, theme.rule, 0.75);
        return parties(stripBottom - 30, 'plain') - 26;
      }
      case 'minimal': {
        const top = PAGE_H - 60;
        let leftBottom = top;
        if (logo) {
          const size = drawLogo(L, top + 6, 130, 50);
          leftBottom = top + 6 - size.height - 8;
          text(
            fitText(fonts.displayBold, layout.business.name, 12, CW * 0.55),
            L,
            leftBottom - 10,
            12,
            fonts.displayBold,
            theme.ink,
          );
          leftBottom -= 16;
        } else {
          const nameLines = wrap(fonts.displayBold, layout.business.name, 20, CW * 0.55).slice(
            0,
            2,
          );
          let baseline = top - 14;
          for (const nameLine of nameLines) {
            text(nameLine, L, baseline, 20, fonts.displayBold, theme.ink);
            baseline -= 23;
          }
          leftBottom = baseline + 8;
        }
        const title = copy.title.charAt(0) + copy.title.slice(1).toLowerCase();
        text(title, R, top - 20, 36, fonts.display, theme.ink, 'right');
        text(layout.number, R, top - 38, 10, fonts.regular, theme.muted, 'right');
        const ruleY = Math.min(leftBottom, top - 50) - 12;
        line(L, ruleY, R, ruleY, theme.accent, 0.75);
        const stripBottom = metaStrip(ruleY - 16, { boxed: false, labelHex: theme.muted });
        line(L, stripBottom - 12, R, stripBottom - 12, theme.rule, 0.5);
        return parties(stripBottom - 32, 'plain') - 30;
      }
      case 'bold': {
        const top = PAGE_H - 44;
        let leftBottom = top;
        if (logo) {
          const size = drawLogo(L, top, 140, 60);
          leftBottom = top - size.height - 8;
          text(
            fitText(fonts.bold, layout.business.name, 13, CW * 0.5),
            L,
            leftBottom - 11,
            13,
            fonts.bold,
            theme.ink,
          );
          leftBottom -= 16;
        } else {
          const nameLines = wrap(fonts.bold, layout.business.name, 22, CW * 0.5).slice(0, 3);
          let baseline = top - 20;
          for (const nameLine of nameLines) {
            text(nameLine, L, baseline, 22, fonts.bold, theme.ink);
            baseline -= 25;
          }
          leftBottom = baseline + 10;
        }
        const boxW = 206;
        text(
          (layout.kind === 'estimate' ? copy.estimateTotal : copy.balanceDue).toUpperCase(),
          R,
          top - 4,
          7.5,
          fonts.bold,
          theme.muted,
          'right',
        );
        text(
          money(layout.kind === 'estimate' ? layout.totalCents : layout.balanceDueCents),
          R,
          top - 26,
          20,
          fonts.bold,
          theme.accentText,
          'right',
        );
        const boxBottom = metaBox(R - boxW, top - 38, boxW, {
          fill: INK_HEX,
          labelHex: '#C7CDD6',
          valueHex: '#FFFFFF',
          bar: theme.accent,
        });
        const headerBottom = Math.min(leftBottom, boxBottom) - 24;
        return parties(headerBottom, 'ruled') - 26;
      }
      case 'contractor': {
        const bandH = 120;
        rect(0, PAGE_H - bandH, PAGE_W, bandH, theme.dark);
        hazardStripe(PAGE_H - bandH - 8, 8);
        const titleHex = contrast(theme.accent, theme.dark) >= 3 ? theme.accent : '#FFFFFF';
        let x = L;
        if (logo) {
          const size = fitBox(logo, 96, 52);
          roundRect(L, PAGE_H - 30, size.width + 14, size.height + 14, 4, '#FFFFFF');
          drawLogo(L + 7, PAGE_H - 37, 96, 52);
          x = L + size.width + 30;
        }
        const nameWidth = R - x - 200;
        const nameLines = wrap(fonts.bold, layout.business.name, 17, nameWidth).slice(0, 2);
        let baseline = PAGE_H - 50;
        for (const nameLine of nameLines) {
          text(nameLine, x, baseline, 17, fonts.bold, '#FFFFFF');
          baseline -= 20;
        }
        for (const detail of [layout.business.contact, layout.business.address]) {
          const first = detail
            .split(/\s*\|\s*|\n/)
            .filter(Boolean)
            .join('  ·  ');
          if (!first) continue;
          text(
            fitText(fonts.regular, first, 8.5, nameWidth),
            x,
            baseline + 2,
            8.5,
            fonts.regular,
            '#C7CDD6',
          );
          baseline -= 12;
        }
        text(copy.title, R, PAGE_H - 62, 36, fonts.bold, titleHex, 'right');
        text(`# ${layout.number}`, R, PAGE_H - 84, 11, fonts.bold, '#FFFFFF', 'right');
        const stripBottom = metaStrip(PAGE_H - bandH - 26, { boxed: true, labelHex: theme.muted });
        let bottom = parties(stripBottom - 14, 'boxed') - 14;
        if (notes) {
          // Job / Project panel uses the notes the sender already wrote.
          const noteLines = wrap(fonts.regular, notes, 9, CW - 28);
          const visible = noteLines.slice(0, 8);
          const height = 26 + visible.length * 12 + 8;
          rect(L, bottom - height, CW, height, theme.tint);
          rect(L, bottom - height, 4, height, theme.accent);
          text(copy.jobProject.toUpperCase(), L + 16, bottom - 16, 7.5, fonts.bold, theme.ink);
          let noteBaseline = bottom - 31;
          for (const noteLine of visible) {
            text(noteLine, L + 16, noteBaseline, 9, fonts.regular, theme.ink);
            noteBaseline -= 12;
          }
          contractorNotesOverflow = noteLines.slice(8).join('\n');
          bottom -= height + 14;
        }
        return bottom - 10;
      }
      default: {
        // classic
        rect(0, PAGE_H - 10, PAGE_W, 10, theme.accent);
        const top = PAGE_H - 46;
        let leftBottom = top;
        if (logo) {
          const size = drawLogo(L, top, 140, 60);
          leftBottom = top - size.height - 8;
          text(
            fitText(fonts.bold, layout.business.name, 12, CW * 0.5),
            L,
            leftBottom - 10,
            12,
            fonts.bold,
            theme.ink,
          );
          leftBottom -= 16;
        } else {
          const nameLines = wrap(fonts.bold, layout.business.name, 18, CW * 0.5).slice(0, 3);
          let baseline = top - 16;
          for (const nameLine of nameLines) {
            text(nameLine, L, baseline, 18, fonts.bold, theme.ink);
            baseline -= 21;
          }
          leftBottom = baseline + 8;
        }
        text(copy.title, R, top - 26, 34, fonts.bold, theme.accentText, 'right');
        const boxW = 214;
        const boxBottom = metaBox(R - boxW, top - 42, boxW, {
          fill: theme.tint,
          labelHex: theme.muted,
          valueHex: theme.ink,
          bar: theme.accent,
        });
        const headerBottom = Math.min(leftBottom, boxBottom) - 26;
        return parties(headerBottom, 'ruled') - 26;
      }
    }
  };

  let contractorNotesOverflow = '';

  const addPage = (first: boolean) => {
    page = doc.addPage([PAGE_W, PAGE_H]);
    pages.push(page);
    drawPageBackground();
    y = first ? drawFirstHeader() : drawContinuationHeader();
  };

  // --- line-item table ---------------------------------------------------------
  const qtyW = 46;
  const rateW = 82;
  const amountW = 92;
  const descW = CW - qtyW - rateW - amountW;
  const cellPad = 10;
  const tableHeaderH = 24;
  const grid = theme.template === 'contractor';

  const drawTableHeader = () => {
    rect(L, y - tableHeaderH, CW, tableHeaderH, theme.tableHeaderFill);
    const baseline = y - 15.5;
    const hex = theme.tableHeaderText;
    text(copy.description.toUpperCase(), L + cellPad, baseline, 8, fonts.bold, hex);
    text(copy.qty.toUpperCase(), L + descW + qtyW - cellPad, baseline, 8, fonts.bold, hex, 'right');
    text(
      copy.rate.toUpperCase(),
      L + descW + qtyW + rateW - cellPad,
      baseline,
      8,
      fonts.bold,
      hex,
      'right',
    );
    text(copy.amount.toUpperCase(), R - cellPad, baseline, 8, fonts.bold, hex, 'right');
    y -= tableHeaderH;
  };

  const drawTable = () => {
    if (y - tableHeaderH - 26 < bottomLimit) addPage(false);
    drawTableHeader();
    layout.lineItems.forEach((item, index) => {
      const descLines = wrap(fonts.regular, item.description, 9.5, descW - cellPad * 2);
      const rowH = Math.max(26, descLines.length * 12.5 + 13);
      if (y - rowH < bottomLimit) {
        addPage(false);
        drawTableHeader();
      }
      if (index % 2 === 1) rect(L, y - rowH, CW, rowH, theme.zebra);
      if (grid) {
        strokeRect(L, y - rowH, CW, rowH, '#C9CED6', 0.75);
        for (const x of [L + descW, L + descW + qtyW, L + descW + qtyW + rateW]) {
          line(x, y, x, y - rowH, '#C9CED6', 0.75);
        }
      } else {
        line(L, y - rowH, R, y - rowH, theme.rule, 0.5);
      }
      const baseline = y - 16.5;
      descLines.forEach((descLine, lineIndex) => {
        text(descLine, L + cellPad, baseline - lineIndex * 12.5, 9.5, fonts.regular, theme.ink);
      });
      text(
        formatLayoutQuantity(item.quantity),
        L + descW + qtyW - cellPad,
        baseline,
        9.5,
        fonts.regular,
        theme.ink,
        'right',
      );
      text(
        money(item.unitAmountCents),
        L + descW + qtyW + rateW - cellPad,
        baseline,
        9.5,
        fonts.regular,
        theme.ink,
        'right',
      );
      text(money(item.amountCents), R - cellPad, baseline, 9.5, fonts.bold, theme.ink, 'right');
      y -= rowH;
    });
    if (!grid)
      line(
        L,
        y,
        R,
        y,
        theme.template === 'minimal' ? theme.accent : theme.rule,
        theme.template === 'minimal' ? 0.75 : 1,
      );
  };

  // --- totals + how to pay -------------------------------------------------------
  const totalsW = 238;
  const totalsX = R - totalsW;
  const totalsRows: { label: string; value: string; strong?: boolean }[] = [
    { label: copy.subtotal, value: money(layout.subtotalCents) },
    ...(layout.discountCents > 0
      ? [{ label: copy.discount, value: `-${money(layout.discountCents)}` }]
      : []),
    ...(layout.taxRatePercent > 0 || layout.taxCents !== 0
      ? [
          {
            label: `${copy.tax} (${formatTaxRate(layout.taxRatePercent)})`,
            value: money(layout.taxCents),
          },
        ]
      : []),
    ...layout.adjustments.map((item) => ({
      label: localizeAdjustmentLabel(item.label, language),
      value: money(item.amountCents),
    })),
    { label: copy.total, value: money(layout.totalCents), strong: true },
    ...(layout.amountPaidCents > 0
      ? [{ label: copy.amountPaid, value: `-${money(layout.amountPaidCents)}` }]
      : []),
    ...(layout.kind === 'estimate' && layout.depositCents
      ? [{ label: copy.depositRequested, value: money(layout.depositCents) }]
      : []),
  ];
  const rowH = 19;
  const balanceH = 58;
  const totalsH = totalsRows.length * rowH + 12 + balanceH;

  const panelW = totalsX - 22 - L;
  const panelPad = 14;
  const panelItems = paymentInstructions.map((item) => {
    const head = wrap(fonts.bold, item.label, 9.5, panelW - panelPad * 2);
    const value = item.value ? wrap(fonts.regular, item.value, 9.5, panelW - panelPad * 2) : [];
    const detail = item.detail ? wrap(fonts.regular, item.detail, 8, panelW - panelPad * 2) : [];
    return {
      head,
      value,
      detail,
      height: head.length * 12.5 + value.length * 12.5 + detail.length * 10.5 + 8,
    };
  });
  const panelH = panelItems.length
    ? 30 + panelItems.reduce((sum, item) => sum + item.height, 0) + 6
    : 0;

  const drawTotals = () => {
    const blockH = Math.max(totalsH, panelH) + 22;
    if (y - blockH < bottomLimit) addPage(false);
    const top = y - 22;
    let rowTop = top;
    totalsRows.forEach((row) => {
      const baseline = rowTop - 13;
      if (row.strong) line(totalsX, rowTop - 1, R, rowTop - 1, theme.ink, 0.9);
      const font = row.strong ? fonts.bold : fonts.regular;
      const size = row.strong ? 10.5 : 9.5;
      text(
        fitText(font, row.label, size, totalsW - 110),
        totalsX + 4,
        baseline - (row.strong ? 1 : 0),
        size,
        font,
        row.strong ? theme.ink : theme.muted,
      );
      text(row.value, R - 4, baseline - (row.strong ? 1 : 0), size, font, theme.ink, 'right');
      rowTop -= rowH;
    });
    const boxTop = rowTop - 8;
    roundRect(
      totalsX,
      boxTop,
      totalsW,
      balanceH,
      theme.template === 'contractor' ? 0 : 5,
      theme.balanceFill,
    );
    const label = (layout.kind === 'estimate' ? copy.estimateTotal : copy.balanceDue).toUpperCase();
    const showDue = layout.kind === 'invoice' && Boolean(layout.dueDate);
    text(
      label,
      totalsX + 14,
      showDue ? boxTop - 23 : boxTop - balanceH / 2 - 3,
      8.5,
      fonts.bold,
      theme.balanceText,
    );
    if (showDue) {
      text(
        `${copy.dueBy} ${date(layout.dueDate)}`,
        totalsX + 14,
        boxTop - 36,
        8,
        fonts.regular,
        mixHex(theme.balanceText, theme.balanceFill, 0.2),
      );
    }
    const amount = money(layout.kind === 'estimate' ? layout.totalCents : layout.balanceDueCents);
    let amountSize = 22;
    while (amountSize > 13 && widthOf(fonts.bold, amount, amountSize) > totalsW - 120)
      amountSize -= 1;
    text(
      amount,
      R - 14,
      boxTop - balanceH / 2 - amountSize * 0.35,
      amountSize,
      fonts.bold,
      theme.balanceText,
      'right',
    );

    if (panelItems.length) {
      if (theme.template === 'minimal') {
        line(L, top, L, top - panelH, theme.accent, 1);
      } else {
        rect(L, top - panelH, panelW, panelH, theme.tint);
        rect(L, top - panelH, 3, panelH, theme.accent);
      }
      if (theme.template === 'contractor')
        strokeRect(L, top - panelH, panelW, panelH, '#C9CED6', 0.75);
      sectionLabel(
        copy.howToPay,
        L + panelPad,
        top - 18,
        theme.template === 'contractor' ? theme.ink : theme.accentText,
      );
      let baseline = top - 36;
      for (const item of panelItems) {
        for (const head of item.head) {
          text(head, L + panelPad, baseline, 9.5, fonts.bold, theme.ink);
          baseline -= 12.5;
        }
        for (const value of item.value) {
          text(value, L + panelPad, baseline, 9.5, fonts.regular, theme.ink);
          baseline -= 12.5;
        }
        for (const detail of item.detail) {
          text(detail, L + panelPad, baseline, 8, fonts.regular, theme.muted);
          baseline -= 10.5;
        }
        baseline -= 8;
      }
    }
    y = top - Math.max(totalsH, panelH);
  };

  // --- notes -----------------------------------------------------------------
  const drawNotes = () => {
    const body = theme.template === 'contractor' ? contractorNotesOverflow : notes;
    if (!body) return;
    const noteLines = wrap(fonts.regular, body, 9, CW);
    y -= 26;
    if (y - 30 < bottomLimit) addPage(false);
    sectionLabel(
      theme.template === 'contractor' ? `${copy.jobProject} (${copy.continued})` : copy.notes,
      L,
      y - 8,
      theme.template === 'minimal' ? theme.muted : theme.accentText,
    );
    if (theme.template !== 'minimal') line(L, y - 13, L + 36, y - 13, theme.accent, 1.5);
    y -= 28;
    for (const noteLine of noteLines) {
      if (y - 12 < bottomLimit) addPage(false);
      text(noteLine, L, y, 9, fonts.regular, theme.ink);
      y -= 12.5;
    }
  };

  // --- footer (after pagination so page totals are known) --------------------
  const drawFooters = () => {
    const total = pages.length;
    pages.forEach((footerPage, index) => {
      page = footerPage;
      const pageLabel = copy.page(index + 1, total);
      let textHex = theme.muted;
      let pageHex = theme.muted;
      const footerLeft = L;
      switch (theme.template) {
        case 'modern':
          rect(0, 0, PAGE_W, footerH, theme.accent);
          textHex = mixHex(theme.onAccent, theme.accent, 0.15);
          pageHex = theme.onAccent;
          break;
        case 'contractor':
          rect(0, 0, PAGE_W, footerH, theme.dark);
          rect(0, footerH, PAGE_W, 3, theme.accent);
          textHex = '#C7CDD6';
          pageHex = contrast(theme.accent, theme.dark) >= 3 ? theme.accent : '#FFFFFF';
          break;
        case 'minimal':
          line(L, footerH, R, footerH, theme.rule, 0.5);
          break;
        case 'bold':
          line(L, footerH, R, footerH, theme.ink, 1.5);
          pageHex = theme.ink;
          break;
        default:
          rect(0, 0, PAGE_W, 4, theme.accent);
          line(L, footerH, R, footerH, theme.rule, 0.75);
      }
      const firstBaseline = footerH - 16 - (footerLines.length > 1 ? 0 : 2);
      footerLines.forEach((footerLine, lineIndex) => {
        text(footerLine, footerLeft, firstBaseline - lineIndex * 9.5, 7.5, fonts.regular, textHex);
      });
      text(pageLabel, R, firstBaseline, 7.5, fonts.bold, pageHex, 'right');
    });
  };

  addPage(true);
  drawTable();
  drawTotals();
  drawNotes();
  drawFooters();
  return doc.save();
}
