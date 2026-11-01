// @polsia:user-owned — pure helpers for rendering approved testimonial quotes.
import type { TestimonialItem } from '@/lib/testimonials/content';

export type QuotePart = { text: string; bold: boolean };

/**
 * Splits a quote into plain and emphasized runs. Phrases are matched in order and must appear
 * verbatim; a phrase that is not found is ignored, so the quote text is never altered.
 */
export function splitQuoteByPhrases(
  quote: string,
  phrases: readonly string[] | undefined,
): QuotePart[] {
  const parts: QuotePart[] = [];
  let cursor = 0;
  for (const phrase of phrases ?? []) {
    if (!phrase) continue;
    const start = quote.indexOf(phrase, cursor);
    if (start < 0) continue;
    if (start > cursor) parts.push({ text: quote.slice(cursor, start), bold: false });
    parts.push({ text: phrase, bold: true });
    cursor = start + phrase.length;
  }
  if (cursor < quote.length) parts.push({ text: quote.slice(cursor), bold: false });
  return parts;
}

/** "Lawn care · San Antonio, TX", "Lawn care", or null — only from fields the owner filled in. */
export function testimonialAttribution(
  item: Pick<TestimonialItem, 'authorTrade' | 'authorCity'>,
): string | null {
  const parts = [item.authorTrade?.trim(), item.authorCity?.trim()].filter(
    (value): value is string => Boolean(value),
  );
  return parts.length > 0 ? parts.join(' · ') : null;
}
