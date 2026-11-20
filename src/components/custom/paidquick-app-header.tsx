// @polsia:user-owned — shared PaidQuick navigation for auth and workspace surfaces.

'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './paidquick-app-header.module.css';
import { type SiteMenuLink, SiteMobileMenu } from './site-mobile-menu';

const homepageLinks: readonly SiteMenuLink[] = [
  { href: '/#templates', label: 'Templates' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#pricing', label: 'Pricing' },
  { href: '/compare', label: 'Compare' },
  { href: '/blog', label: 'Blog' },
  { href: '/help', label: 'Help' },
  { href: '/refer', label: 'Refer & Earn', highlight: true },
];

// Spanish header: Spanish pages where they exist (templates, home, Refer & Earn); pricing,
// compare, blog and help are English-only pages (the footer marks blog and help "en inglés";
// the header keeps labels short so they fit beside the account links).
const spanishLinks: readonly SiteMenuLink[] = [
  { href: '/es/plantillas', label: 'Plantillas' },
  { href: '/es', label: 'Cómo funciona' },
  { href: '/pro', label: 'Precios' },
  { href: '/compare', label: 'Comparar' },
  { href: '/blog', label: 'Blog' },
  { href: '/help', label: 'Ayuda' },
  { href: '/es/refiere', label: 'Refiere y gana', highlight: true },
];

export function PaidQuickAppHeader({
  children,
  language = 'en',
}: {
  children?: ReactNode;
  /** Header copy language; Spanish on /es pages and bilingual pages with Spanish saved. */
  language?: 'en' | 'es';
}) {
  const links = language === 'es' ? spanishLinks : homepageLinks;
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link
          href={language === 'es' ? '/es' : '/'}
          prefetch={false}
          className={styles.brand}
          aria-label={language === 'es' ? 'Inicio de PaidQuick' : 'PaidQuick home'}
        >
          <Image src="/icon.svg" alt="" width={30} height={30} priority />
          <span>PaidQuick</span>
        </Link>
        <nav
          className={styles.links}
          aria-label={language === 'es' ? 'Páginas de PaidQuick' : 'PaidQuick homepage'}
        >
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={item.highlight ? `${styles.link} ${styles.highlight}` : styles.link}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.actions}>
          {children}
          <SiteMobileMenu links={links} language={language} />
        </div>
      </div>
    </header>
  );
}
