// @polsia:user-owned — phone/tablet menu for the PaidQuick headers (the inline links hide
// below 1180px). A native <details> so it works before JS loads; closes after a tap.

'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useRef } from 'react';
import styles from './site-mobile-menu.module.css';

export interface SiteMenuLink {
  href: string;
  label: string;
  highlight?: boolean;
}

export function SiteMobileMenu({
  links,
  language = 'en',
}: {
  links: readonly SiteMenuLink[];
  language?: 'en' | 'es';
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const close = () => ref.current?.removeAttribute('open');

  return (
    <details ref={ref} className={styles.menu}>
      <summary className={styles.toggle} aria-label={language === 'es' ? 'Menú' : 'Menu'}>
        <Menu aria-hidden="true" className={styles.openIcon} />
        <X aria-hidden="true" className={styles.closeIcon} />
      </summary>
      <nav className={styles.panel} aria-label={language === 'es' ? 'Menú del sitio' : 'Site menu'}>
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={close}
            className={item.highlight ? `${styles.link} ${styles.highlight}` : styles.link}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </details>
  );
}
