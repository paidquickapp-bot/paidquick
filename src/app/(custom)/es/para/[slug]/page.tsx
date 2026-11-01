// @polsia:user-owned — Spanish "app de facturas para <oficio>" landing pages.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocumentLang } from '@/components/custom/document-lang';
import { TradeLanding } from '@/components/custom/trade-landing';
import { RememberUiLanguage } from '@/components/custom/ui-language';
import {
  PRO_MONTHLY_PRICE_USD,
  PRO_YEARLY_PRICE_USD,
  PRO_YEARLY_SAVINGS_PERCENT,
} from '@/lib/business/pro';
import {
  spanishTradeLandingPage,
  spanishTradeLandingPages,
  spanishTradeLandingPath,
  spanishTradeLandingSlugs,
  tradeLandingLanguages,
  tradeLandingPath,
} from '@/lib/business/trade-landing-pages';
import { uiCopy } from '@/lib/i18n/ui-copy';
import { seoMetadata } from '@/lib/seo';

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return spanishTradeLandingSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = spanishTradeLandingPage(slug);
  if (!page) return {};
  return seoMetadata({
    title: page.metaTitle,
    description: page.metaDescription,
    path: spanishTradeLandingPath(page.slug),
    locale: 'es_US',
    alternateLocale: ['en_US'],
    languages: tradeLandingLanguages(page.twinSlug, page.slug),
  });
}

export default async function SpanishTradeLandingRoute({ params }: PageProps) {
  const { slug } = await params;
  const page = spanishTradeLandingPage(slug);
  if (!page) notFound();

  const otherTrades = spanishTradeLandingSlugs
    .filter((other) => other !== page.slug)
    .map((other) => ({
      slug: other,
      trade: spanishTradeLandingPages[other].trade,
      href: spanishTradeLandingPath(other),
    }));
  const pricingSummary = uiCopy('es').auth.pricingSummary(
    PRO_MONTHLY_PRICE_USD,
    PRO_YEARLY_PRICE_USD,
    PRO_YEARLY_SAVINGS_PERCENT,
  );

  return (
    <main lang="es" className="min-h-screen overflow-x-clip bg-background text-foreground">
      <DocumentLang lang="es" />
      <RememberUiLanguage language="es" />
      <TradeLanding
        page={page}
        language="es"
        path={spanishTradeLandingPath(page.slug)}
        twinPath={tradeLandingPath(page.twinSlug)}
        otherTrades={otherTrades}
        pricingSummary={pricingSummary}
      />
    </main>
  );
}
