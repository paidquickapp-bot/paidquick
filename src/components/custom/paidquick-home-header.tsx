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
          <Image src="/icon.svg" alt="PaidQuick logo" width={34} height={34} priority />
          <span>PaidQuick</span>
        </Link>
        <nav className={styles.navLinks} aria-label="PaidQuick homepage">
          <Link href="#why-paidquick">Why PaidQuick</Link>
          <Link href="#work">How it works</Link>
          <Link href="#pricing">Pricing</Link>
          <Link href="/blog">Guides</Link>
          <Link href="/help">Help</Link>
        </nav>
        <div className={styles.navActions}>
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
