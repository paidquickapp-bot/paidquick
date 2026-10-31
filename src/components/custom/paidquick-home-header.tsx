// @polsia:user-owned — account-aware header for the PaidQuick homepage.

import Image from 'next/image';
import Link from 'next/link';
import { AuthNav } from '@/components/custom/auth-nav';
import { Button } from '@/components/ui/button';
import styles from './paidquick-home.module.css';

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
          <Link href="#templates">Templates</Link>
          <Link href="#how-it-works">How it works</Link>
          <Link href="#pricing">Pricing</Link>
          <Link href="/compare">Compare</Link>
          <Link href="/blog">Guides</Link>
          <Link href="/help">Help</Link>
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
        </div>
      </div>
    </header>
  );
}
