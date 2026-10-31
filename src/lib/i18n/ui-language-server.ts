// @polsia:user-owned — server helper that resolves the visitor's UI language.
import 'server-only';

import { cookies } from 'next/headers';
import { resolveUiLanguage, UI_LANGUAGE_COOKIE, type UiLanguage } from '@/lib/i18n/ui-language';

/** Resolve from an optional `?lang=` value and the `pq_lang` cookie. */
export async function getUiLanguage(langParam?: string | string[] | null): Promise<UiLanguage> {
  let cookieValue: string | null = null;
  try {
    cookieValue = (await cookies()).get(UI_LANGUAGE_COOKIE)?.value ?? null;
  } catch {
    // Outside a request (static checks) the default language applies.
  }
  return resolveUiLanguage({ langParam: langParam ?? null, cookieValue });
}
