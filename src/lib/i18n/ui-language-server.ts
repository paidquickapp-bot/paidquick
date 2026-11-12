// @polsia:user-owned — server helper that resolves the visitor's UI language.
import 'server-only';

import { cookies, headers } from 'next/headers';
import {
  normalizeUiLanguage,
  resolveUiLanguage,
  UI_LANGUAGE_COOKIE,
  type UiLanguage,
  uiLanguageFromAcceptLanguage,
} from '@/lib/i18n/ui-language';

async function readUiLanguageCookieValue(): Promise<string | null> {
  try {
    return (await cookies()).get(UI_LANGUAGE_COOKIE)?.value ?? null;
  } catch {
    // Outside a request (static checks) the default language applies.
    return null;
  }
}

/** Resolve from an optional `?lang=` value and the `pq_lang` cookie. */
export async function getUiLanguage(langParam?: string | string[] | null): Promise<UiLanguage> {
  const cookieValue = await readUiLanguageCookieValue();
  return resolveUiLanguage({ langParam: langParam ?? null, cookieValue });
}

/**
 * Pro dashboard language: the saved `pq_lang` cookie first, then the browser's
 * Accept-Language (Spanish when it prefers "es"), otherwise English.
 */
export async function getDashboardUiLanguage(): Promise<UiLanguage> {
  const saved = normalizeUiLanguage(await readUiLanguageCookieValue());
  if (saved) return saved;
  try {
    return uiLanguageFromAcceptLanguage((await headers()).get('accept-language'));
  } catch {
    return 'en';
  }
}
