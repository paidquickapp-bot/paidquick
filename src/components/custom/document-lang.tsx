// @polsia:user-owned — sets <html lang> for one page.
//
// The root layout (framework-owned) renders a single site-wide `lang` from
// src/lib/locale.ts. Pages in another language mount this so assistive tech and
// the browser see the right language after hydration; it restores the previous
// value when the visitor navigates away.

'use client';

import { useEffect } from 'react';

export function DocumentLang({ lang }: { lang: string }) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = lang;
    return () => {
      root.lang = previous;
    };
  }, [lang]);
  return null;
}
