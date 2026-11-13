// @polsia:user-owned — programmatic SEO URLs for /sitemap.xml: dynamic [slug]
// pages (e.g. /champions/[slug]) that aren't in the nav menu. Edit this file,
// never src/app/sitemap.ts (framework-owned). Return one entry per page with an
// app-absolute `path` ('/...'); may be async to fetch data. Return [] if none.
//
//   export async function seoRoutes(): Promise<SeoRoute[]> {
//     const items = await getItems();
//     return items.map((i) => ({ path: `/items/${i.slug}`, priority: 0.6 }));
//   }
import type { MetadataRoute } from 'next';
import { estimateTemplateSlugs } from '@/lib/business/estimate-template-pages';
import { invoiceTemplateSlugs } from '@/lib/business/invoice-template-pages';
import {
  spanishEstimateTemplatePages,
  spanishEstimateTemplateSlugs,
  spanishInvoiceTemplatePages,
  spanishInvoiceTemplateSlugs,
} from '@/lib/business/spanish-template-pages';
import {
  spanishTradeLandingPages,
  spanishTradeLandingPath,
  spanishTradeLandingSlugs,
  tradeLandingPages,
  tradeLandingPath,
  tradeLandingSlugs,
} from '@/lib/business/trade-landing-pages';
import { siteUrl } from '@/lib/site';

/** App-absolute `path` (e.g. /items/aatrox) + optional Next sitemap fields. */
export type SeoRoute = { path: string } & Omit<MetadataRoute.Sitemap[number], 'url'>;

/** Sitemap hreflang alternates (absolute URLs) for an English page and its Spanish twin. */
function languageAlternates(enPath: string, esPath: string): SeoRoute['alternates'] {
  return { languages: { 'en-US': `${siteUrl}${enPath}`, 'es-US': `${siteUrl}${esPath}` } };
}

const spanishInvoiceSlugByEnglish = new Map(
  spanishInvoiceTemplateSlugs.map((slug) => [spanishInvoiceTemplatePages[slug].enSlug, slug]),
);
const spanishEstimateSlugByEnglish = new Map(
  spanishEstimateTemplateSlugs.flatMap((slug) => {
    const page = spanishEstimateTemplatePages[slug];
    return page ? [[page.enSlug, slug] as const] : [];
  }),
);

/** Blog posts not already listed in the footer (src/lib/nav.ts). */
const blogPosts = [
  '/blog/how-much-to-charge-for-lawn-mowing',
  '/blog/how-to-ask-a-client-for-a-deposit',
  '/blog/get-paid-with-zelle-venmo-cash-app',
  '/blog/zelle-vs-venmo-vs-cash-app-vs-paypal-fees',
  '/blog/how-to-show-a-deposit-on-an-invoice',
  '/blog/how-to-write-a-payment-reminder-message',
];

export async function seoRoutes(): Promise<SeoRoute[]> {
  return [
    { path: '/for', priority: 0.75, alternates: languageAlternates('/for', '/es/para') },
    ...tradeLandingSlugs.map((slug) => ({
      path: tradeLandingPath(slug),
      priority: 0.75,
      alternates: languageAlternates(
        tradeLandingPath(slug),
        spanishTradeLandingPath(tradeLandingPages[slug].twinSlug),
      ),
    })),
    { path: '/es/para', priority: 0.7, alternates: languageAlternates('/for', '/es/para') },
    ...spanishTradeLandingSlugs.map((slug) => ({
      path: spanishTradeLandingPath(slug),
      priority: 0.7,
      alternates: languageAlternates(
        tradeLandingPath(spanishTradeLandingPages[slug].twinSlug),
        spanishTradeLandingPath(slug),
      ),
    })),
    ...blogPosts.map((path) => ({ path, priority: 0.6 })),
    { path: '/compare', priority: 0.8 },
    { path: '/compare/invoice-fly', priority: 0.7 },
    { path: '/es', priority: 0.8, alternates: languageAlternates('/', '/es') },
    { path: '/refer', priority: 0.7, alternates: languageAlternates('/refer', '/es/refiere') },
    { path: '/es/refiere', priority: 0.7, alternates: languageAlternates('/refer', '/es/refiere') },
    {
      path: '/help/customer-not-paying',
      priority: 0.75,
      alternates: languageAlternates('/help/customer-not-paying', '/es/cliente-no-paga'),
    },
    {
      path: '/es/cliente-no-paga',
      priority: 0.75,
      alternates: languageAlternates('/help/customer-not-paying', '/es/cliente-no-paga'),
    },
    {
      path: '/invoice-templates',
      priority: 0.75,
      alternates: languageAlternates('/invoice-templates', '/es/plantillas'),
    },
    { path: '/estimate-templates', priority: 0.7 },
    ...invoiceTemplateSlugs.map((slug) => {
      const spanishSlug = spanishInvoiceSlugByEnglish.get(slug);
      return {
        path: `/invoice-template/${slug}`,
        priority: 0.7,
        ...(spanishSlug
          ? {
              alternates: languageAlternates(
                `/invoice-template/${slug}`,
                `/es/plantilla-factura/${spanishSlug}`,
              ),
            }
          : {}),
      };
    }),
    ...estimateTemplateSlugs.map((slug) => {
      const spanishSlug = spanishEstimateSlugByEnglish.get(slug);
      return {
        path: `/estimate-template/${slug}`,
        priority: 0.65,
        ...(spanishSlug
          ? {
              alternates: languageAlternates(
                `/estimate-template/${slug}`,
                `/es/plantilla-cotizacion/${spanishSlug}`,
              ),
            }
          : {}),
      };
    }),
    {
      path: '/es/plantillas',
      priority: 0.7,
      alternates: languageAlternates('/invoice-templates', '/es/plantillas'),
    },
    ...spanishInvoiceTemplateSlugs.map((slug) => ({
      path: `/es/plantilla-factura/${slug}`,
      priority: 0.65,
      alternates: languageAlternates(
        `/invoice-template/${spanishInvoiceTemplatePages[slug].enSlug}`,
        `/es/plantilla-factura/${slug}`,
      ),
    })),
    ...spanishEstimateTemplateSlugs.flatMap((slug) => {
      const page = spanishEstimateTemplatePages[slug];
      return page
        ? [
            {
              path: `/es/plantilla-cotizacion/${slug}`,
              priority: 0.6,
              alternates: languageAlternates(
                `/estimate-template/${page.enSlug}`,
                `/es/plantilla-cotizacion/${slug}`,
              ),
            },
          ]
        : [];
    }),
  ];
}
