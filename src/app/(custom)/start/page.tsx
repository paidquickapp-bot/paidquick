// @polsia:user-owned — focused, noindex invoice-first campaign landing page.
//
// Phone-first: on a 390px screen the first view is a one-line intro and then the invoice
// form itself ("Your business name"). The Pro trial pitch follows the form.

import type { Metadata } from 'next';
import { AdLandingHelp, AdLandingIntro, AdLandingProOffer } from '@/components/custom/ad-landing';
import styles from '@/components/custom/ad-landing.module.css';
import { InvoiceEditor } from '@/components/custom/invoice-editor';
import { UiLanguageProvider } from '@/components/custom/ui-language';
import { AD_LANDING_FORM_ID, adLandingTrialHref } from '@/lib/business/ad-landing';
import { normalizeUiLanguage } from '@/lib/i18n/ui-language';
import { getUiLanguage } from '@/lib/i18n/ui-language-server';
import { seoMetadata } from '@/lib/seo';

export const metadata: Metadata = seoMetadata({
  title: 'Get Paid Faster With a Free Invoice',
  description: 'Start a clear invoice for free. No account is needed to begin.',
  path: '/start',
  noindex: true,
});

export const dynamic = 'force-dynamic';

interface StartPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function StartPage({ searchParams }: StartPageProps) {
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
      <main className={styles.page}>
        <AdLandingIntro />
        <section
          id={AD_LANDING_FORM_ID}
          className={styles.invoiceSection}
          aria-labelledby={`${AD_LANDING_FORM_ID}-title`}
        >
          <InvoiceEditor compactStart />
        </section>
        <AdLandingProOffer trialHref={adLandingTrialHref(params)} />
        <AdLandingHelp />
      </main>
    </UiLanguageProvider>
  );
}
