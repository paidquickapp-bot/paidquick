// @polsia:user-owned — page-specific SEO metadata for public PaidQuick pages.

import type { Metadata } from 'next';
import { googleSiteVerificationCode, siteName } from '@/lib/brand';
import { siteUrl } from '@/lib/site';

type SeoMetadataOptions = {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  /** Open Graph locale, e.g. 'es_US'. */
  locale?: string;
  /** Open Graph alternate locales, e.g. ['en_US']. */
  alternateLocale?: string[];
  /** hreflang alternates: language tag -> app path, e.g. { 'es-US': '/es' }. */
  languages?: Record<string, string>;
};

/** hreflang pairs shared by the English home page and the Spanish landing page. */
export const homeLanguageAlternates: Record<string, string> = {
  'en-US': '/',
  'es-US': '/es',
  'x-default': '/',
};

function absoluteUrl(path: string): string {
  return `${siteUrl}${path === '/' ? '' : path}`;
}

export function seoMetadata({
  title,
  description,
  path,
  image = '/opengraph-image',
  type = 'website',
  noindex = false,
  locale,
  alternateLocale,
  languages,
}: SeoMetadataOptions): Metadata {
  const pageUrl = absoluteUrl(path);
  const metadata: Metadata = {
    title: { absolute: title },
    description,
    alternates: {
      canonical: pageUrl,
      ...(languages
        ? {
            languages: Object.fromEntries(
              Object.entries(languages).map(([lang, href]) => [lang, absoluteUrl(href)]),
            ),
          }
        : {}),
    },
    openGraph: {
      type,
      ...(locale ? { locale } : {}),
      ...(alternateLocale ? { alternateLocale } : {}),
      url: pageUrl,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: `${siteName} — ${title}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
    ...(googleSiteVerificationCode ? { verification: { google: googleSiteVerificationCode } } : {}),
  };
  return metadata;
}
