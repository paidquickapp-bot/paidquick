// @polsia:user-owned — PaidQuick public header and shared footer navigation.

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AuthNav } from '@/components/custom/auth-nav';
import { PaidQuickAppHeader } from '@/components/custom/paidquick-app-header';
import { ProtectedEmailLink } from '@/components/custom/protected-email-link';
import { ThemeToggle } from '@/components/custom/theme-toggle';
import { PrivacyChoicesLink } from '@/components/custom/tiktok-pixel';
import { useSavedUiLanguage } from '@/components/custom/ui-language';
import { useSession } from '@/lib/auth-client';
import { normalizeUiLanguage, writeUiLanguageCookie } from '@/lib/i18n/ui-language';
import { type NavGroup, type NavItem, navItems } from '@/lib/nav';

// Footer links marked requiresAuth stay hidden until the installed auth session exists.
function useIsAuthenticated(): boolean {
  const { data } = useSession();
  return Boolean(data?.user);
}

function visibleItems(group: NavGroup, isAuthenticated: boolean): NavItem[] {
  return navItems
    .filter((item) => item.group === group && (!item.requiresAuth || isAuthenticated))
    .sort(
      (a, b) =>
        (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
        a.label.localeCompare(b.label),
    );
}

// Member and admin shells own navigation on their routes, including loading states.
function hasOwnNavigation(pathname: string) {
  return (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/') ||
    // The phone app's start screen draws its own header.
    pathname === '/app' ||
    pathname.startsWith('/app/')
  );
}

const languageLinkClass =
  'rounded-full px-2 py-1 text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline sm:text-sm';

/** Pages that render their own copy in the saved UI language (pq_lang cookie). */
function followsUiLanguage(pathname: string) {
  return pathname === '/invoice' || pathname === '/login' || pathname === '/signup';
}

function isSpanishPath(pathname: string) {
  return pathname === '/es' || pathname.startsWith('/es/');
}

/**
 * Language the header and footer show: Spanish on /es pages; on bilingual pages the same
 * language the page itself uses (`?lang=` first, then the saved preference), English elsewhere.
 */
export function headerLanguage(
  pathname: string,
  saved: string | null,
  langParam: string | null = null,
): 'en' | 'es' {
  if (isSpanishPath(pathname)) return 'es';
  if (!followsUiLanguage(pathname)) return 'en';
  return (normalizeUiLanguage(langParam) ?? normalizeUiLanguage(saved)) === 'es' ? 'es' : 'en';
}

/** `?lang=` of the current address (after hydration), so the header matches the page. */
function usePageLangParam(): string | null {
  const [lang, setLang] = useState<string | null>(null);
  useEffect(() => {
    try {
      setLang(new URLSearchParams(window.location.search).get('lang'));
    } catch {
      setLang(null);
    }
  }, []);
  return lang;
}

/**
 * "Español" / "English" header link. It saves the UI language preference (pq_lang) and
 * either reloads a bilingual page in place or goes to the matching landing page.
 */
function LanguageNavLink({ pathname }: { pathname: string }) {
  const saved = useSavedUiLanguage();
  const langParam = usePageLangParam();
  const showingSpanish = headerLanguage(pathname, saved, langParam) === 'es';
  const target = showingSpanish ? 'en' : 'es';
  const href = followsUiLanguage(pathname)
    ? pathname
    : target === 'es'
      ? '/es'
      : pathname.startsWith('/es/plantilla')
        ? '/invoice-templates'
        : '/';
  return (
    <a
      href={href}
      hrefLang={target}
      lang={target}
      className={languageLinkClass}
      onClick={(event) => {
        writeUiLanguageCookie(target);
        if (followsUiLanguage(pathname)) {
          // Drop ?lang= so the saved preference decides, and re-render in the new language.
          event.preventDefault();
          window.location.assign(pathname);
        }
      }}
    >
      {target === 'es' ? 'Español' : 'English'}
    </a>
  );
}

export function SiteNav() {
  const pathname = usePathname();
  const language = headerLanguage(pathname, useSavedUiLanguage(), usePageLangParam());
  if (hasOwnNavigation(pathname)) return null;
  // The configured landing supplies its own header and footer.
  if (pathname === '/' || pathname === '/start' || pathname === '/tiktok') return null;

  if (pathname === '/login' || pathname === '/signup') {
    return (
      <PaidQuickAppHeader language={language}>
        <LanguageNavLink pathname={pathname} />
        <AuthNav
          language={language}
          className="flex items-center gap-1.5"
          buttonClassName="min-h-10 rounded-full px-2.5 text-xs font-semibold sm:px-3 sm:text-sm"
        />
      </PaidQuickAppHeader>
    );
  }

  return (
    <PaidQuickAppHeader language={language}>
      <LanguageNavLink pathname={pathname} />
      <AuthNav
        language={language}
        className="flex items-center gap-1.5"
        buttonClassName="min-h-10 rounded-full px-2.5 text-xs font-semibold sm:px-3 sm:text-sm"
      />
      <ThemeToggle />
    </PaidQuickAppHeader>
  );
}

type FooterLink = { label: string; href: string };

/** Spanish footer for /es pages (and /invoice, /login, /signup when Spanish is saved). */
export const SPANISH_FOOTER_GROUPS: readonly [string, readonly FooterLink[]][] = [
  [
    'Producto',
    [
      { label: 'Factura gratis', href: '/invoice?lang=es' },
      { label: 'PaidQuick Pro', href: '/pro' },
      { label: 'Comparar apps de facturación', href: '/compare' },
      { label: 'English', href: '/' },
    ],
  ],
  [
    'Plantillas',
    [
      { label: 'Plantillas de factura por oficio', href: '/es/plantillas' },
      { label: 'Cotización de pintura', href: '/es/plantilla-cotizacion/pintura' },
      { label: 'Cotización de limpieza', href: '/es/plantilla-cotizacion/limpieza' },
      { label: 'Cotización de césped', href: '/es/plantilla-cotizacion/cuidado-de-cesped' },
      {
        label: 'Cotización de lavado a presión',
        href: '/es/plantilla-cotizacion/lavado-a-presion',
      },
    ],
  ],
  [
    'Guías',
    [
      { label: '¿El cliente no te paga?', href: '/es/cliente-no-paga' },
      { label: 'Blog (en inglés)', href: '/blog' },
      { label: 'Ayuda (en inglés)', href: '/help' },
    ],
  ],
  [
    'Para tu oficio',
    [
      { label: 'Cuidado de césped', href: '/es/para/cuidado-de-cesped' },
      { label: 'Limpieza', href: '/es/para/limpieza' },
      { label: 'Pintura', href: '/es/para/pintura' },
      { label: 'Lavado a presión', href: '/es/para/lavado-a-presion' },
      { label: 'Handyman', href: '/es/para/handyman' },
      { label: 'Todos los oficios', href: '/es/para' },
    ],
  ],
  [
    'Empresa',
    [
      { label: 'Acerca de PaidQuick', href: '/about' },
      { label: 'Contacto', href: '/contact' },
      { label: 'support@\u200Bpaidquickapp.com', href: 'mailto:support@paidquickapp.com' },
      { label: 'Política de privacidad', href: '/privacy' },
      { label: 'Términos del servicio', href: '/terms' },
    ],
  ],
];

const footerCopy = {
  en: {
    tagline: 'Estimates, invoices and a clearer view of your money.',
    base: 'PaidQuick never processes or holds client payments.',
    privacy: 'Privacy choices',
    nav: 'Footer',
    more: 'More links',
  },
  es: {
    tagline: 'Cotizaciones, facturas y una vista más clara de tu dinero.',
    base: 'PaidQuick nunca procesa ni guarda los pagos de tus clientes.',
    privacy: 'Opciones de privacidad',
    nav: 'Pie de página',
    more: 'Más enlaces',
  },
} as const;

export function SiteFooter() {
  const isAuthenticated = useIsAuthenticated();
  const pathname = usePathname();
  const saved = useSavedUiLanguage();
  const langParam = usePageLangParam();
  if (hasOwnNavigation(pathname)) return null;

  const footer = visibleItems('footer', isAuthenticated);
  if (pathname === '/' || pathname === '/start') return null;
  if (footer.length === 0) return null;

  const spanish = headerLanguage(pathname, saved, langParam) === 'es';
  const text = footerCopy[spanish ? 'es' : 'en'];

  const ungrouped: FooterLink[] = spanish ? [] : footer.filter((item) => !item.footerGroup);
  const grouped = new Map<string, NavItem[]>();
  for (const item of footer) {
    if (!item.footerGroup) continue;
    const items = grouped.get(item.footerGroup);
    if (items) items.push(item);
    else grouped.set(item.footerGroup, [item]);
  }

  const groupOrder = ['Product', 'Templates', 'Guides', 'Company'];
  const groups: readonly (readonly [string, readonly FooterLink[]])[] = spanish
    ? SPANISH_FOOTER_GROUPS
    : [...grouped].sort(
        ([a], [b]) =>
          (groupOrder.indexOf(a) + 1 || groupOrder.length + 1) -
          (groupOrder.indexOf(b) + 1 || groupOrder.length + 1),
      );

  return (
    <footer className="site-footer border-t border-border">
      <div className="mx-auto grid w-[min(calc(100%-2rem),70rem)] gap-10 py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] md:py-14">
        <div className="flex flex-col items-start gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 text-[1.0625rem] font-bold tracking-tight text-foreground"
          >
            <Image src="/icon.svg" alt="" width={28} height={28} className="rounded-lg" />
            PaidQuick
          </Link>
          <p className="max-w-[26ch] text-sm leading-6 text-muted-foreground">{text.tagline}</p>
        </div>
        <nav
          aria-label={text.nav}
          className="grid grid-cols-2 gap-x-6 gap-y-8 text-sm sm:grid-cols-4"
        >
          {groups.map(([title, items]) => (
            <section
              key={title}
              aria-labelledby={`footer-group-${title.replace(/[^a-z0-9]+/gi, '-')}`}
              className="min-w-0"
            >
              <h2
                id={`footer-group-${title.replace(/[^a-z0-9]+/gi, '-')}`}
                className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-foreground"
              >
                {title}
              </h2>
              <ul className="flex flex-col">
                {items.map((item) => (
                  <li key={item.href}>
                    {item.href.startsWith('mailto:') ? (
                      <ProtectedEmailLink
                        email={item.href.slice('mailto:'.length)}
                        className="inline-flex min-h-9 max-w-full flex-wrap items-center py-1 leading-5 text-muted-foreground transition-colors hover:text-foreground"
                      />
                    ) : (
                      <Link
                        href={item.href}
                        className="inline-flex min-h-9 items-center py-1 leading-5 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {ungrouped.length > 0 ? (
            <section aria-label={text.more} className="min-w-0">
              <ul className="flex flex-col">
                {ungrouped.map((item) => (
                  <li key={item.href}>
                    {item.href.startsWith('mailto:') ? (
                      <ProtectedEmailLink
                        email={item.href.slice('mailto:'.length)}
                        className="inline-flex min-h-9 max-w-full flex-wrap items-center py-1 leading-5 text-muted-foreground transition-colors hover:text-foreground"
                      />
                    ) : (
                      <Link
                        href={item.href}
                        className="inline-flex min-h-9 items-center py-1 leading-5 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </nav>
      </div>
      <div className="mx-auto flex w-[min(calc(100%-2rem),70rem)] flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border py-6 text-xs text-muted-foreground">
        <span>{text.base}</span>
        <PrivacyChoicesLink
          className="min-h-9 underline underline-offset-4 transition-colors hover:text-foreground"
          label={text.privacy}
        />
      </div>
    </footer>
  );
}
