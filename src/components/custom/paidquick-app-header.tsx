// @polsia:user-owned — shared PaidQuick navigation for auth and workspace surfaces.

'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './paidquick-app-header.module.css';
import { SiteMobileMenu } from './site-mobile-menu';

const homepageLinks = [
  { href: '/#templates', label: 'Templates' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#pricing', label: 'Pricing' },
  { href: '/compare', label: 'Compare' },
  { href: '/blog', label: 'Blog' },
  { href: '/help', label: 'Help' },
  { href: '/refer', label: 'Refer & Earn', highlight: true },
] as const;

export function PaidQuickAppHeader({ children }: { children?: ReactNode }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" prefetch={false} className={styles.brand} aria-label="PaidQuick home">
          <Image src="/icon.svg" alt="" width={30} height={30} priority />
          <span>PaidQuick</span>
        </Link>
        <nav className={styles.links} aria-label="PaidQuick homepage">
          {homepageLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={'highlight' in item ? `${styles.link} ${styles.highlight}` : styles.link}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.actions}>
          {children}
          <SiteMobileMenu links={homepageLinks} />
        </div>
      </div>
    </header>
  );
}
