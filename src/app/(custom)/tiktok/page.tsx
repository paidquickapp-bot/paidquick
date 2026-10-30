// @polsia:user-owned — focused PaidQuick TikTok campaign landing page.

import { ArrowRight, Check, LockKeyhole } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Reveal } from '@/components/custom/motion-kit/reveal';
import { getPublicProPricingSummary } from '@/lib/business/pro';
import { seoMetadata } from '@/lib/seo';
import styles from './tiktok-page.module.css';

const stillCaptures = [
  {
    src: '/assets/paidquick-estimate-workspace-sent-clean.png',
    alt: 'PaidQuick Estimates workspace showing a sent sample estimate for Sample Client',
    label: 'Send a clear estimate before the work begins.',
  },
  {
    src: '/assets/paidquick-estimate-review-clean-final.png',
    alt: 'PaidQuick client-facing estimate review page with the estimate details and approval area',
    label: 'Let your client review and approve the work.',
  },
  {
    src: '/assets/paidquick-estimate-hosted-invoice.png',
    alt: 'PaidQuick hosted invoice created from the accepted sample estimate',
    label: 'Turn accepted work into a hosted invoice you can send.',
  },
] as const;

export const metadata: Metadata = seoMetadata({
  title: 'Stop Chasing Payments. Start Getting Paid.',
  description:
    'PaidQuick helps freelancers move from estimate to deposit to invoice without chasing payment.',
  path: '/tiktok',
  image: '/sample-invoice-og.png?v=2',
  noindex: true,
});

export const dynamic = 'force-dynamic';

export default function TikTokPage() {
  const pricingSummary = getPublicProPricingSummary();

  return (
    <main className={styles.page}>
      <section className={styles.hero} aria-labelledby="tiktok-title">
        <div className={styles.heroInner}>
          <Reveal className={styles.heroCopy} trigger="load" as="div">
            <p className={styles.eyebrow}>PaidQuick for freelancers</p>
            <h1 id="tiktok-title">Stop Chasing Payments. Start Getting Paid.</h1>
            <p className={styles.lead}>
              Turn an approved estimate into a deposit and a polished invoice your client can pay
              through the provider you already use.
            </p>
            <div className={styles.actions}>
              <Link
                className={styles.primaryAction}
                href="/signup?plan=monthly"
                data-paidquick-funnel="free-trial-cta"
                aria-describedby="trial-disclosure"
              >
                Start My 7-Day Free Trial
                <ArrowRight aria-hidden="true" size={18} />
              </Link>
              <Link className={styles.secondaryAction} href="/invoice">
                Create a Free Invoice
              </Link>
            </div>
            <p id="trial-disclosure" className={styles.disclosure}>
              {pricingSummary} Pro pauses after 7 days unless you choose a plan.
            </p>
            <p className={styles.trustLine}>
              <LockKeyhole aria-hidden="true" size={15} /> PaidQuick never processes or holds
              payments.
            </p>
          </Reveal>

          <Reveal className={styles.heroVisual} trigger="load" delay={0.08} variant="scale">
            <div className={styles.visualLabel}>Real PaidQuick screen capture</div>
            <div className={styles.heroCapture}>
              <Image
                src="/assets/paidquick-estimate-review-clean-final.png"
                alt="PaidQuick estimate review screen for a sample client"
                fill
                priority
                unoptimized
                sizes="(max-width: 780px) 92vw, 46vw"
              />
            </div>
            <p className={styles.visualCaption}>Approve the work. Keep the next step obvious.</p>
          </Reveal>
        </div>
      </section>

      <section className={styles.walkthroughSection} aria-labelledby="walkthrough-title">
        <div className={styles.contentWidth}>
          <Reveal className={styles.sectionIntro} as="div">
            <p className={styles.eyebrow}>See the handoff</p>
            <h2 id="walkthrough-title">Estimate to deposit to invoice.</h2>
            <p>
              These genuine PaidQuick still captures show the handoff from an estimate to a hosted
              invoice.
            </p>
          </Reveal>
          <Reveal className={styles.walkthroughCard} delay={0.08} as="div">
            <div className={styles.walkthroughHeader}>
              <div>
                <p className={styles.cardEyebrow}>Genuine still captures</p>
                <h3>Keep the handoff clear.</h3>
              </div>
            </div>
            <div className={styles.stillGrid}>
              {stillCaptures.map((capture) => (
                <figure className={styles.stillCard} key={capture.src}>
                  <div className={styles.stillImage}>
                    <Image
                      src={capture.src}
                      alt={capture.alt}
                      fill
                      unoptimized
                      sizes="(max-width: 780px) 88vw, 28vw"
                    />
                  </div>
                  <figcaption>{capture.label}</figcaption>
                </figure>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className={styles.closeSection} aria-labelledby="close-title">
        <div className={styles.contentWidth}>
          <div className={styles.closeCard}>
            <div>
              <p className={styles.eyebrow}>Your next invoice</p>
              <h2 id="close-title">Make payment the easy part.</h2>
            </div>
            <ul className={styles.benefits}>
              <li>
                <Check aria-hidden="true" size={17} /> 7-day free trial, no card needed.
              </li>
              <li>
                <Check aria-hidden="true" size={17} /> Keep your payment accounts in your control.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
