// @polsia:user-owned — site/UI language preference (separate from the customer document language).
//
// The UI language controls PaidQuick's own copy (labels, buttons, help text). The
// customer document language (src/lib/contracts/document-language.ts) controls what
// the client sees on the PDF, emails and hosted pages. They default together but can differ.

export type UiLanguage = 'en' | 'es';

export const UI_LANGUAGES: readonly UiLanguage[] = ['en', 'es'];

/** Cookie set by the header "Español" link, the /es pages and the in-tool switch. */
export const UI_LANGUAGE_COOKIE = 'pq_lang';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function normalizeUiLanguage(value: unknown): UiLanguage | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'es' || normalized.startsWith('es-')) return 'es';
  if (normalized === 'en' || normalized.startsWith('en-')) return 'en';
  return null;
}

/** `?lang=` wins over the saved cookie; English is the default. */
export function resolveUiLanguage(input: {
  langParam?: string | string[] | null;
  cookieValue?: string | null;
}): UiLanguage {
  const param = Array.isArray(input.langParam) ? input.langParam[0] : input.langParam;
  return normalizeUiLanguage(param) ?? normalizeUiLanguage(input.cookieValue) ?? 'en';
}

/**
 * Preferred UI language from an Accept-Language header: Spanish when the highest-weighted
 * language is Spanish ("es", "es-MX", ...), otherwise English.
 */
export function uiLanguageFromAcceptLanguage(header: string | null | undefined): UiLanguage {
  if (!header) return 'en';
  let best: { tag: string; q: number } | null = null;
  for (const part of header.split(',')) {
    const [rawTag, ...params] = part.trim().split(';');
    const tag = rawTag?.trim().toLowerCase();
    if (!tag || tag === '*') continue;
    const qParam = params.map((param) => param.trim()).find((param) => param.startsWith('q='));
    const q = qParam ? Number(qParam.slice(2)) : 1;
    if (!Number.isFinite(q) || q <= 0) continue;
    if (!best || q > best.q) best = { tag, q };
  }
  return best && (best.tag === 'es' || best.tag.startsWith('es-')) ? 'es' : 'en';
}

/** Reads `pq_lang` from a `document.cookie` / Cookie header string. */
export function readUiLanguageCookie(cookieHeader: string | null | undefined): UiLanguage | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === UI_LANGUAGE_COOKIE) return normalizeUiLanguage(decodeURIComponent(rest.join('=')));
  }
  return null;
}

export function uiLanguageCookieString(language: UiLanguage): string {
  return `${UI_LANGUAGE_COOKIE}=${language}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}

/** Browser-only: persist the preference. Safe to call when cookies are blocked. */
export function writeUiLanguageCookie(language: UiLanguage): void {
  if (typeof document === 'undefined') return;
  try {
    // biome-ignore lint/suspicious/noDocumentCookie: a tiny first-party preference cookie.
    document.cookie = uiLanguageCookieString(language);
  } catch {
    // Blocked cookies only mean the preference is not remembered.
  }
}
