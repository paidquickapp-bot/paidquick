// @polsia:user-owned — "Tú en español. Tu cliente en inglés.": translates the invoice line
// descriptions a contractor typed, so the client gets a fully English (or Spanish) invoice.
//
// Free, FREE_TRANSLATIONS_PER_DAY per visitor per Eastern-time day. The limit is kept in memory
// (the web service runs one instance); a deploy or restart resets it, which only ever errs in the
// visitor's favour. A per-IP cap stops someone clearing their browser to get unlimited calls.
// Needs ANTHROPIC_API_KEY in the server environment (DigitalOcean). Without it the feature
// reports itself unavailable and the editor hides the button.
import 'server-only';
import { FREE_TRANSLATIONS_PER_DAY } from '@/lib/contracts/description-translation';

export const TRANSLATION_MODEL = 'claude-haiku-5-5';
const IP_DAILY_CAP = 12;
const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';

export function translationApiKey(): string | null {
  return process.env.ANTHROPIC_API_KEY?.trim() || null;
}

/** "2026-11-19" in America/New_York, so the free count resets at midnight Eastern. */
export function easternDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function createDailyTranslationLimiter(
  visitorLimit = FREE_TRANSLATIONS_PER_DAY,
  ipLimit = IP_DAILY_CAP,
) {
  let day = '';
  const used = new Map<string, number>();
  const roll = (now: Date) => {
    const today = easternDay(now);
    if (today !== day) {
      day = today;
      used.clear();
    }
  };
  const keys = (visitor: string, ip: string) => [`v:${visitor}`, `ip:${ip}`] as const;
  return {
    remaining(visitor: string, ip: string, now = new Date()): number {
      roll(now);
      const [visitorKey, ipKey] = keys(visitor, ip);
      return Math.max(
        0,
        Math.min(visitorLimit - (used.get(visitorKey) ?? 0), ipLimit - (used.get(ipKey) ?? 0)),
      );
    },
    take(visitor: string, ip: string, now = new Date()): boolean {
      if (this.remaining(visitor, ip, now) <= 0) return false;
      for (const key of keys(visitor, ip)) used.set(key, (used.get(key) ?? 0) + 1);
      return true;
    },
    refund(visitor: string, ip: string) {
      for (const key of keys(visitor, ip)) {
        const count = used.get(key) ?? 0;
        if (count > 0) used.set(key, count - 1);
      }
    },
  };
}

export const translationLimiter = createDailyTranslationLimiter();

const LANGUAGE_NAME = { en: 'English', es: 'Spanish' } as const;

export function translationSystemPrompt(from: 'en' | 'es', to: 'en' | 'es'): string {
  return [
    `You translate invoice line-item descriptions written by small US service contractors (painters, cleaners, landscapers, handymen, roofers) from ${LANGUAGE_NAME[from]} to ${LANGUAGE_NAME[to]}.`,
    'The translation goes on an invoice the contractor sends to a customer, so write short, plain, professional line items the way a US contractor would.',
    'Rules:',
    '- Translate meaning, not word for word. Keep each line about as short as the original.',
    '- Never change numbers, prices, quantities, measurements, dates, addresses, people or company names, brand or product names. Keep units as written (sq ft, ft, gal).',
    '- Understand contractor Spanglish and regional words: liqueo/lique = leak, roofo/rufo = roof, yarda = yard, troca = truck, carpeta = carpet, la trim/el trim = trim, sheetrock = drywall, mapear = mop, vacunear/vaquear = vacuum, washear = wash, pintar la casa por fuera = exterior house painting.',
    '- If a line is already in the target language, return it unchanged.',
    '- Do not add explanations, notes, prices or extra words.',
    `Reply with JSON only: {"translations": [...]} with exactly one string per input line, in the same order.`,
  ].join('\n');
}

export type TranslateResult =
  | { ok: true; translations: string[] }
  | { ok: false; reason: 'unavailable' | 'failed'; upstream?: number; type?: string };

export async function translateDescriptions(
  lines: readonly string[],
  from: 'en' | 'es',
  to: 'en' | 'es',
  fetchImpl: typeof fetch = fetch,
): Promise<TranslateResult> {
  const apiKey = translationApiKey();
  if (!apiKey) return { ok: false, reason: 'unavailable' };
  try {
    const response = await fetchImpl(ANTHROPIC_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: TRANSLATION_MODEL,
        max_tokens: 2000,
        // Haiku 5.5 rejects temperature/top_p/top_k; low effort keeps thinking (and cost) minimal.
        output_config: { effort: 'low' },
        system: translationSystemPrompt(from, to),
        messages: [{ role: 'user', content: JSON.stringify({ lines }) }],
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      // Keep the service's status and error type (never the key) so a failure can be diagnosed.
      const error = (await response.json().catch(() => null)) as {
        error?: { type?: string };
      } | null;
      return {
        ok: false,
        reason: 'failed',
        upstream: response.status,
        type: error?.error?.type?.slice(0, 64),
      };
    }
    const body = (await response.json()) as { content?: { type: string; text?: string }[] };
    const text = body.content?.find((part) => part.type === 'text')?.text ?? '';
    const translations = parseTranslations(text, lines.length);
    return translations
      ? { ok: true, translations }
      : { ok: false, reason: 'failed', type: 'unreadable_reply' };
  } catch (error) {
    return {
      ok: false,
      reason: 'failed',
      type: error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'network',
    };
  }
}

/** Reads {"translations": [...]} (tolerating a code fence) and checks one line per input. */
export function parseTranslations(text: string, expected: number): string[] | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(text.slice(start, end + 1)) as { translations?: unknown };
    const list = parsed.translations;
    if (!Array.isArray(list) || list.length !== expected) return null;
    const clean = list.map((item) => (typeof item === 'string' ? item.trim().slice(0, 400) : ''));
    return clean.every(Boolean) ? clean : null;
  } catch {
    return null;
  }
}
