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
};

export function seoMetadata({
  title,
  description,
  path,
  image = '/opengraph-image',
  type = 'website',
  noindex = false,
}: SeoMetadataOptions): Metadata {
  const pageUrl = `${siteUrl}${path === '/' ? '' : path}`;
  const metadata: Metadata = {
    title: { absolute: title },
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      type,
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
