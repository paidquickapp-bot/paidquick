// @polsia:user-owned — server helper that resolves the visitor's UI language.
import 'server-only';

import { cookies } from 'next/headers';
import {
  normalizeUiLanguage,
  resolveUiLanguage,
  UI_LANGUAGE_COOKIE,
  type UiLanguage,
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
 * Pro dashboard language: the saved `pq_lang` cookie (set only when the person picks a language
 * themselves), otherwise English. A Spanish phone or browser no longer switches the dashboard to
 * Spanish on its own (William, Nov 13, 2026: default to English unless they chose Spanish).
 */
export async function getDashboardUiLanguage(): Promise<UiLanguage> {
  return normalizeUiLanguage(await readUiLanguageCookieValue()) ?? 'en';
}
