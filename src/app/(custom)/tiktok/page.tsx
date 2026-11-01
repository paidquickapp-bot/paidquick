// @polsia:user-owned — focused PaidQuick TikTok campaign landing page.
//
// Phone-first: most TikTok clicks open in the in-app browser on a phone, so the first screen
// is a one-line intro and the free invoice form. Screen captures and the Pro pitch follow
// below the form and load lazily.

import type { Metadata } from 'next';
import Image from 'next/image';
import { AdLandingHelp, AdLandingIntro, AdLandingProOffer } from '@/components/custom/ad-landing';
import landing from '@/components/custom/ad-landing.module.css';
import { InvoiceEditor } from '@/components/custom/invoice-editor';
import { UiLanguageProvider } from '@/components/custom/ui-language';
import { AD_LANDING_FORM_ID, adLandingTrialHref } from '@/lib/business/ad-landing';
import { normalizeUiLanguage } from '@/lib/i18n/ui-language';
import { getUiLanguage } from '@/lib/i18n/ui-language-server';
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
  title: 'Make Your Free Invoice. Get Paid Faster.',
  description:
    'Make a free invoice on your phone and download the PDF instantly. No signup. Try Pro for tap-to-pay invoice links.',
  path: '/tiktok',
  image: '/sample-invoice-og.png?v=2',
  noindex: true,
});

export const dynamic = 'force-dynamic';

interface TikTokPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TikTokPage({ searchParams }: TikTokPageProps) {
  const params = await searchParams;
  const langParam = params?.lang;
  const uiLanguage = await getUiLanguage(langParam);

  return (
    <UiLanguageProvider
      initialLanguage={uiLanguage}
      persistInitial={
        normalizeUiLanguage(Array.isArray(langParam) ? langParam[0] : langParam) !== null
      }
    >
      <main className={landing.page}>
        <AdLandingIntro />
        <section
          id={AD_LANDING_FORM_ID}
          className={landing.invoiceSection}
          aria-labelledby={`${AD_LANDING_FORM_ID}-title`}
        >
          <InvoiceEditor compactStart />
        </section>
        <AdLandingProOffer trialHref={adLandingTrialHref(params)} />

        <section className={styles.walkthroughSection} aria-labelledby="walkthrough-title">
          <p className={styles.eyebrow}>See the handoff</p>
          <h2 id="walkthrough-title">Estimate to deposit to invoice.</h2>
          <p className={styles.sectionLead}>
            These genuine PaidQuick still captures show the handoff from an estimate to a hosted
            invoice.
          </p>
          <div className={styles.stillGrid}>
            {stillCaptures.map((capture) => (
              <figure className={styles.stillCard} key={capture.src}>
                <div className={styles.stillImage}>
                  <Image
                    src={capture.src}
                    alt={capture.alt}
                    fill
                    unoptimized
                    loading="lazy"
                    sizes="(max-width: 780px) 88vw, 28vw"
                  />
                </div>
                <figcaption>{capture.label}</figcaption>
              </figure>
            ))}
          </div>
        </section>
        <AdLandingHelp />
      </main>
    </UiLanguageProvider>
  );
}
