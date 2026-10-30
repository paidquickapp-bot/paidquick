// @polsia:user-owned — JSON-LD blocks for PaidQuick's public content.

import { siteName } from '@/lib/brand';
import { siteUrl } from '@/lib/site';

type JsonLdValue = Record<string, unknown>;

export function JsonLd({ data }: { data: JsonLdValue }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json">{json}</script>;
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; path: string }[] }) {
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.name,
          item: `${siteUrl}${item.path === '/' ? '' : item.path}`,
        })),
      }}
    />
  );
}

export function ArticleJsonLd({
  headline,
  description,
  path,
}: {
  headline: string;
  description: string;
  path: string;
}) {
  const url = `${siteUrl}${path}`;
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline,
        description,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        url,
        image: `${siteUrl}/opengraph-image`,
        author: { '@type': 'Organization', name: siteName, url: siteUrl },
        publisher: {
          '@type': 'Organization',
          name: siteName,
          url: siteUrl,
          logo: { '@type': 'ImageObject', url: `${siteUrl}/icon.svg` },
        },
      }}
    />
  );
}

export function ArticleStructuredData({
  headline,
  description,
  path,
}: {
  headline: string;
  description: string;
  path: string;
}) {
  return (
    <>
      <ArticleJsonLd headline={headline} description={description} path={path} />
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Guides', path: '/blog' },
          { name: headline, path },
        ]}
      />
    </>
  );
}
