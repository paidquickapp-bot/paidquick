// @polsia:user-owned — public invoice generator shell.
import type { Metadata } from 'next';
import { InvoiceEditor } from '@/components/custom/invoice-editor';
import { InvoicePageIntro, InvoicePageTemplatesCta } from '@/components/custom/invoice-page-copy';
import { UiLanguageProvider } from '@/components/custom/ui-language';
import { normalizeUiLanguage } from '@/lib/i18n/ui-language';
import { getUiLanguage } from '@/lib/i18n/ui-language-server';
import { seoMetadata } from '@/lib/seo';

const invoiceTitle = 'Free invoice generator: unlimited, no signup.';
const invoiceDescription =
  'Make unlimited free invoices without an account. Fill in the essentials and download the PDF instantly. No signup or email needed.';
export const metadata: Metadata = seoMetadata({
  title: invoiceTitle,
  description: invoiceDescription,
  path: '/invoice',
  image: '/sample-invoice-og.png?v=2',
});

interface InvoicePageProps {
  searchParams?: Promise<{ lang?: string | string[] | undefined }>;
}

export default async function InvoicePage({ searchParams }: InvoicePageProps) {
  const params = await searchParams;
  const langParam = Array.isArray(params?.lang) ? params.lang[0] : params?.lang;
  const uiLanguage = await getUiLanguage(langParam);
  return (
    <UiLanguageProvider
      initialLanguage={uiLanguage}
      persistInitial={normalizeUiLanguage(langParam) !== null}
    >
      <main className="invoice-page">
        <InvoicePageIntro />
        <InvoiceEditor />
        <InvoicePageTemplatesCta />
      </main>
    </UiLanguageProvider>
  );
}
