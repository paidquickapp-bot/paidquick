// @polsia:user-owned — "<trade> invoice app" landing pages.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TradeLanding } from '@/components/custom/trade-landing';
import { getPublicProPricingSummary } from '@/lib/business/pro';
import {
  spanishTradeLandingPath,
  tradeLandingLanguages,
  tradeLandingPage,
  tradeLandingPages,
  tradeLandingPath,
  tradeLandingSlugs,
} from '@/lib/business/trade-landing-pages';
import { seoMetadata } from '@/lib/seo';

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return tradeLandingSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = tradeLandingPage(slug);
  if (!page) return {};
  return seoMetadata({
    title: page.metaTitle,
    description: page.metaDescription,
    path: tradeLandingPath(page.slug),
    locale: 'en_US',
    alternateLocale: ['es_US'],
    languages: tradeLandingLanguages(page.slug, page.twinSlug),
  });
}

export default async function TradeLandingRoute({ params }: PageProps) {
  const { slug } = await params;
  const page = tradeLandingPage(slug);
  if (!page) notFound();

  const otherTrades = tradeLandingSlugs
    .filter((other) => other !== page.slug)
    .map((other) => ({
      slug: other,
      trade: tradeLandingPages[other].h1.replace(/^Free /, ''),
      href: tradeLandingPath(other),
    }));

  return (
    <main className="min-h-screen overflow-x-clip bg-background text-foreground">
      <TradeLanding
        page={page}
        language="en"
        path={tradeLandingPath(page.slug)}
        twinPath={spanishTradeLandingPath(page.twinSlug)}
        otherTrades={otherTrades}
        pricingSummary={getPublicProPricingSummary()}
      />
    </main>
  );
}
