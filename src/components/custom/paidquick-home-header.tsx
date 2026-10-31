// @polsia:user-owned — account-aware header for the PaidQuick homepage.

import Image from 'next/image';
import Link from 'next/link';
import { AuthNav } from '@/components/custom/auth-nav';
import { SiteMobileMenu } from '@/components/custom/site-mobile-menu';
import { Button } from '@/components/ui/button';
import styles from './paidquick-home.module.css';

const homeLinks = [
  { href: '#templates', label: 'Templates' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#pricing', label: 'Pricing' },
  { href: '/compare', label: 'Compare' },
  { href: '/blog', label: 'Blog' },
  { href: '/help', label: 'Help' },
  { href: '/refer', label: 'Refer & Earn', highlight: true },
] as const;

export function PaidQuickHomeHeader({
  staticAccountLinks = false,
}: {
  staticAccountLinks?: boolean;
}) {
  return (
    <header className={styles.header}>
      <div className={styles.navBar}>
        <Link href="/" prefetch={false} className={styles.brand} aria-label="PaidQuick home">
          <Image src="/icon.svg" alt="PaidQuick logo" width={30} height={30} priority />
          <span>PaidQuick</span>
        </Link>
        <nav className={styles.navLinks} aria-label="PaidQuick homepage">
          {homeLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={'highlight' in item ? styles.navHighlight : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.navActions}>
          <Link href="/es" hrefLang="es" lang="es" className={styles.langLink}>
            Español
          </Link>
          {staticAccountLinks ? (
            <nav className={styles.homeAuthNav} aria-label="Account">
              <Button asChild variant="ghost" className={styles.homeAuthButton}>
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild className={styles.homeAuthButton}>
                <Link href="/signup">Sign up</Link>
              </Button>
            </nav>
          ) : (
            <AuthNav
              className={styles.homeAuthNav}
              buttonClassName={styles.homeAuthButton}
              optimisticSignedOut
            />
          )}
          <SiteMobileMenu links={homeLinks} />
        </div>
      </div>
    </header>
  );
}
