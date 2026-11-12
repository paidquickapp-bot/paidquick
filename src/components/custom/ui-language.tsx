// @polsia:user-owned — UI language context, switch and cookie helpers (English / Español).
'use client';

import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { type DashboardCopy, dashboardCopy } from '@/lib/i18n/dashboard-copy';
import { type UiCopy, uiCopy } from '@/lib/i18n/ui-copy';
import {
  readUiLanguageCookie,
  type UiLanguage,
  writeUiLanguageCookie,
} from '@/lib/i18n/ui-language';

type UiLanguageContextValue = {
  language: UiLanguage;
  setLanguage: (language: UiLanguage) => void;
};

const UiLanguageContext = createContext<UiLanguageContextValue | null>(null);

/**
 * Wrap a page whose own copy can switch between English and Spanish. The server
 * resolves `initialLanguage` from `?lang=` and the `pq_lang` cookie so the first paint
 * is already in the right language.
 */
export function UiLanguageProvider({
  initialLanguage,
  persistInitial = false,
  children,
}: {
  initialLanguage: UiLanguage;
  /** Save `initialLanguage` to the cookie on mount (e.g. arriving from /invoice?lang=es). */
  persistInitial?: boolean;
  children: ReactNode;
}) {
  const [language, setLanguageState] = useState<UiLanguage>(initialLanguage);

  useEffect(() => {
    if (persistInitial) writeUiLanguageCookie(initialLanguage);
  }, [initialLanguage, persistInitial]);

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = language;
    return () => {
      root.lang = previous;
    };
  }, [language]);

  const setLanguage = useCallback((next: UiLanguage) => {
    setLanguageState(next);
    writeUiLanguageCookie(next);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.delete('lang');
        window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`);
      }
    } catch {
      // The URL stays as it is when history is unavailable.
    }
  }, []);

  return (
    <UiLanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </UiLanguageContext.Provider>
  );
}

/** English when no provider wraps the component. */
export function useUiLanguage(): UiLanguageContextValue {
  return useContext(UiLanguageContext) ?? { language: 'en', setLanguage: writeUiLanguageCookie };
}

export function useUiCopy(): UiCopy {
  return uiCopy(useUiLanguage().language);
}

/** Pro dashboard copy in the current UI language (English outside a provider). */
export function useDashboardCopy(): DashboardCopy {
  return dashboardCopy(useUiLanguage().language);
}

/** Visible "English | Español" switch for PaidQuick's own copy. */
export function UiLanguageSwitch({
  className = '',
  onChange,
  variant = 'default',
}: {
  className?: string;
  onChange?: (language: UiLanguage) => void;
  /** "compact": one small "English · Español" line (invoice form on phones). */
  variant?: 'default' | 'compact';
}) {
  const { language, setLanguage } = useUiLanguage();
  const copy = uiCopy(language);
  const options: { value: UiLanguage; label: string }[] = [
    { value: 'en', label: copy.common.english },
    { value: 'es', label: copy.common.spanish },
  ];
  if (variant === 'compact') {
    return (
      <fieldset className={`flex items-center justify-end gap-1 text-sm ${className}`}>
        <legend className="sr-only">{copy.common.siteLanguage}</legend>
        {options.map((option, index) => {
          const active = language === option.value;
          return (
            <span key={option.value} className="inline-flex items-center gap-1">
              {index > 0 ? (
                <span aria-hidden="true" className="text-muted-foreground">
                  ·
                </span>
              ) : null}
              <button
                type="button"
                lang={option.value}
                aria-pressed={active}
                onClick={() => {
                  if (active) return;
                  setLanguage(option.value);
                  onChange?.(option.value);
                }}
                className={`min-h-8 rounded px-1.5 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? 'text-foreground'
                    : 'text-muted-foreground underline underline-offset-4 hover:text-foreground'
                }`}
              >
                {option.label}
              </button>
            </span>
          );
        })}
      </fieldset>
    );
  }
  return (
    <fieldset className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 ${className}`}>
      <legend className="float-left mr-3 text-sm font-semibold">{copy.common.siteLanguage}</legend>
      <div className="inline-flex rounded-full border border-border bg-background p-0.5">
        {options.map((option) => {
          const active = language === option.value;
          return (
            <button
              key={option.value}
              type="button"
              lang={option.value}
              aria-pressed={active}
              onClick={() => {
                if (active) return;
                setLanguage(option.value);
                onChange?.(option.value);
              }}
              className={`min-h-9 rounded-full px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Saves the UI language preference when a language-specific page is visited (e.g. /es). */
export function RememberUiLanguage({ language }: { language: UiLanguage }) {
  useEffect(() => {
    writeUiLanguageCookie(language);
  }, [language]);
  return null;
}

/** Client-side read of the saved preference (after hydration). */
export function useSavedUiLanguage(): UiLanguage | null {
  const [saved, setSaved] = useState<UiLanguage | null>(null);
  useEffect(() => {
    setSaved(readUiLanguageCookie(document.cookie));
  }, []);
  return saved;
}

/** A plain link that also saves the UI language preference before navigating. */
export function UiLanguageLink({
  language,
  href,
  className,
  children,
}: {
  language: UiLanguage;
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      hrefLang={language}
      lang={language}
      className={className}
      onClick={() => writeUiLanguageCookie(language)}
    >
      {children}
    </a>
  );
}
