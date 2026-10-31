// @polsia:user-owned — PaidQuick's text-first help hub.

import type { Metadata } from 'next';
import Link from 'next/link';
import { seoMetadata } from '@/lib/seo';
import styles from './help-page.module.css';

export const metadata: Metadata = seoMetadata({
  title: 'PaidQuick Help and How-to Guides',
  description:
    'Find written next steps for creating invoices, exploring the Pro trial, preparing estimates, and reviewing deposits and payment reminders.',
  path: '/help',
});

const guides = [
  {
    id: 'free-invoice',
    title: 'Make a free invoice',
    description: 'Fill in the basics and download your invoice PDF instantly. No signup needed.',
    href: '/invoice',
    action: 'Open the invoice maker',
  },
  {
    id: 'trial-setup',
    title: 'Start your 7-day free trial and set up',
    description:
      'Start a 7-day Pro trial without a card, then choose a paid plan if you want to continue.',
    href: '/pro',
    action: 'Explore PaidQuick Pro',
  },
  {
    id: 'estimates-deposits',
    title: 'Send an estimate and collect a deposit',
    description: 'See how PaidQuick Pro connects estimates with optional deposit requests.',
    href: '/pro',
    action: 'See estimates and deposits',
  },
  {
    id: 'invoices-reminders',
    title: 'Send invoices, reminders, and get paid',
    description: 'Review free invoice tools and read guidance for clear payment instructions.',
    href: '/blog',
    action: 'Browse written guides',
  },
] as const;

export default function HelpPage() {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.intro}>
          <p className={styles.kicker}>PaidQuick Help</p>
          <h1>Clear steps for the next thing you need to do.</h1>
          <p className={styles.lead}>
            Find written next steps for invoices, your Pro trial, estimates, deposits, and payment
            reminders.
          </p>
        </header>

        <section aria-labelledby="how-to-guides-heading" className={styles.guidesSection}>
          <div className={styles.sectionHeading}>
            <p className={styles.kicker}>Written guides</p>
            <h2 id="how-to-guides-heading">How-to guides</h2>
          </div>
          <div className={styles.guideGrid}>
            {guides.map((guide, index) => (
              <article
                key={guide.id}
                id={guide.id}
                aria-labelledby={`${guide.id}-title`}
                className={styles.guideCard}
              >
                <div className={styles.guideCopy}>
                  <p className={styles.guideNumber}>Guide {String(index + 1).padStart(2, '0')}</p>
                  <h3 id={`${guide.id}-title`}>{guide.title}</h3>
                  <p className={styles.guideDescription}>{guide.description}</p>
                </div>
                <div className={styles.guideCopy}>
                  <Link className={styles.blogLink} href={guide.href}>
                    {guide.action}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.blogCallout} aria-labelledby="more-guides-heading">
          <div>
            <p className={styles.kicker}>More from PaidQuick</p>
            <h2 id="more-guides-heading">Want to read more?</h2>
          </div>
          <Link href="/blog" className={styles.blogLink}>
            Browse Guides on the blog
          </Link>
        </section>
      </div>
    </main>
  );
}
