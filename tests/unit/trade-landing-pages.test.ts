import { describe, expect, it } from 'vitest';
import {
  spanishTradeLandingPages,
  spanishTradeLandingSlugs,
  tradeLandingPages,
  tradeLandingSlugs,
} from '@/lib/business/trade-landing-pages';
import { seoRoutes } from '@/lib/seo-routes';

describe('trade landing pages', () => {
  it('pairs every English page with a Spanish twin and back', () => {
    for (const slug of tradeLandingSlugs) {
      const twin = tradeLandingPages[slug].twinSlug;
      expect(spanishTradeLandingSlugs).toContain(twin);
      expect(spanishTradeLandingPages[twin as keyof typeof spanishTradeLandingPages].twinSlug).toBe(
        slug,
      );
    }
    expect(spanishTradeLandingSlugs).toHaveLength(tradeLandingSlugs.length);
  });

  it('keeps titles, descriptions and intros unique per page', () => {
    const pages = [...Object.values(tradeLandingPages), ...Object.values(spanishTradeLandingPages)];
    for (const field of ['h1', 'metaTitle', 'metaDescription'] as const) {
      expect(new Set(pages.map((page) => page[field])).size).toBe(pages.length);
    }
    expect(new Set(pages.map((page) => page.intro[0])).size).toBe(pages.length);
    for (const page of pages) {
      expect(page.faq.length).toBeGreaterThanOrEqual(3);
      expect(page.metaDescription.length).toBeLessThanOrEqual(170);
    }
  });

  it('lists every trade page and new blog post in the sitemap routes', async () => {
    const paths = (await seoRoutes()).map((route) => route.path);
    for (const slug of tradeLandingSlugs) expect(paths).toContain(`/for/${slug}`);
    for (const slug of spanishTradeLandingSlugs) expect(paths).toContain(`/es/para/${slug}`);
    expect(paths).toContain('/for');
    expect(paths).toContain('/es/para');
    expect(paths).toContain('/blog/how-much-to-charge-for-lawn-mowing');
    expect(paths).toContain('/blog/how-to-ask-a-client-for-a-deposit');
    expect(paths).toContain('/blog/get-paid-with-zelle-venmo-cash-app');
  });
});
