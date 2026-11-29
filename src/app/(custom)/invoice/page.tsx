// @polsia:user-owned — public invoice generator shell.
import type { Metadata } from 'next';
import { InvoiceEditor } from '@/components/custom/invoice-editor';
import { InvoicePageIntro, InvoicePageTemplatesCta } from '@/components/custom/invoice-page-copy';
import { InvoicePageHowTo } from '@/components/custom/invoice-page-how-to';
import { JsonLd } from '@/components/custom/seo/structured-data';
import { UiLanguageProvider } from '@/components/custom/ui-language';
import { INVOICE_PAGE_FAQ_EN } from '@/lib/business/invoice-page-faq';
import { normalizeUiLanguage } from '@/lib/i18n/ui-language';
import { getUiLanguage } from '@/lib/i18n/ui-language-server';
import { seoMetadata } from '@/lib/seo';

const invoiceTitle = 'Free Invoice Generator: No Signup, Unlimited PDFs | PaidQuick';
const invoiceDescription =
  'Free invoice generator with no sign up: fill in the job, add your Venmo, Cash App, PayPal or Zelle, and download the PDF instantly. Unlimited invoices in English or Spanish.';
export const metadata: Metadata = seoMetadata({
  title: invoiceTitle,
  description: invoiceDescription,
  path: '/invoice',
  image: '/sample-invoice-og.png?v=2',
});

interface InvoicePageProps {
  searchParams?: Promise<{
    lang?: string | string[] | undefined;
    trade?: string | string[] | undefined;
  }>;
}

export default async function InvoicePage({ searchParams }: InvoicePageProps) {
  const params = await searchParams;
  const langParam = Array.isArray(params?.lang) ? params.lang[0] : params?.lang;
  const uiLanguage = await getUiLanguage(langParam);
  const tradeParam = Array.isArray(params?.trade) ? params.trade[0] : params?.trade;
  return (
    <UiLanguageProvider
      initialLanguage={uiLanguage}
      persistInitial={normalizeUiLanguage(langParam) !== null}
    >
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'PaidQuick free invoice generator',
          url: 'https://www.paidquickapp.com/invoice',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Any (web browser)',
          inLanguage: ['en', 'es'],
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          description: invoiceDescription,
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: INVOICE_PAGE_FAQ_EN.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
          })),
        }}
      />
      <main className="invoice-page">
        <InvoicePageIntro trade={tradeParam} />
        <InvoiceEditor />
        <InvoicePageHowTo />
        <InvoicePageTemplatesCta />
      </main>
    </UiLanguageProvider>
  );
}
