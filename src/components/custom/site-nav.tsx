// @polsia:user-owned — PaidQuick public header and shared footer navigation.

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AuthNav } from '@/components/custom/auth-nav';
import { PaidQuickAppHeader } from '@/components/custom/paidquick-app-header';
import { ThemeToggle } from '@/components/custom/theme-toggle';
import { Button } from '@/components/ui/button';
import { useSession } from '@/lib/auth-client';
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
    pathname.startsWith('/dashboard/')
  );
}

export function SiteNav() {
  const pathname = usePathname();
  if (hasOwnNavigation(pathname)) return null;
  // The configured landing supplies its own header and footer.
  if (pathname === '/' || pathname === '/start') return null;

  if (pathname === '/login' || pathname === '/signup') {
    return (
      <PaidQuickAppHeader>
        <AuthNav
          className="flex items-center gap-1.5"
          buttonClassName="min-h-10 rounded-full px-2.5 text-xs font-semibold sm:px-3 sm:text-sm"
        />
      </PaidQuickAppHeader>
    );
  }

  const onSpanishPage = pathname === '/es';
  return (
    <PaidQuickAppHeader>
      <Link
        href={onSpanishPage ? '/' : '/es'}
        hrefLang={onSpanishPage ? 'en' : 'es'}
        lang={onSpanishPage ? 'en' : 'es'}
        className="rounded-full px-2 py-1 text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline sm:text-sm"
      >
        {onSpanishPage ? 'English' : 'Español'}
      </Link>
      <AuthNav
        className="flex items-center gap-1.5"
        buttonClassName="min-h-10 rounded-full px-2.5 text-xs font-semibold sm:px-3 sm:text-sm"
      />
      <ThemeToggle />
    </PaidQuickAppHeader>
  );
}

export function SiteFooter() {
  const isAuthenticated = useIsAuthenticated();
  const pathname = usePathname();
  if (hasOwnNavigation(pathname)) return null;

  const footer = visibleItems('footer', isAuthenticated);
  if (pathname === '/' || pathname === '/start') return null;
  if (footer.length === 0) return null;

  const ungrouped = footer.filter((item) => !item.footerGroup);
  const grouped = new Map<string, NavItem[]>();
  for (const item of footer) {
    if (!item.footerGroup) continue;
    const items = grouped.get(item.footerGroup);
    if (items) items.push(item);
    else grouped.set(item.footerGroup, [item]);
  }

  return (
    <footer className="site-footer border-t border-border">
      <nav
        aria-label="Footer"
        className="mx-auto flex max-w-screen-xl flex-wrap items-start gap-x-8 gap-y-6 px-4 py-6 text-sm"
      >
        {ungrouped.map((item) => (
          <Button key={item.href} asChild variant="link" size="sm">
            <Link href={item.href}>{item.label}</Link>
          </Button>
        ))}
        {[...grouped].map(([title, items]) => (
          <section key={title} aria-labelledby={`footer-group-${title}`} className="flex flex-col">
            <h2
              id={`footer-group-${title}`}
              className="px-3 text-xs font-semibold uppercase tracking-wide"
            >
              {title}
            </h2>
            <div className="flex flex-wrap items-center">
              {items.map((item) => (
                <Button key={item.href} asChild variant="link" size="sm">
                  <Link href={item.href}>{item.label}</Link>
                </Button>
              ))}
            </div>
          </section>
        ))}
      </nav>
    </footer>
  );
}
