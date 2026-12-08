// @polsia:user-owned
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LandingPage } from '@/components/custom/landing/landing-page';
import { landingConfig } from '@/lib/business/landing/config';
import { landingConfigSchema } from '@/lib/business/landing/schema';

// Next's PostCSS plugin format is not consumed by Vitest. Check CSS in the browser.
vi.mock('@/components/custom/landing/campaign-sections.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/editorial-showcase.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/personal-sections.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/commerce-sections.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/landing-page.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/invoice-preview.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/pay-now-band.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/pricing-toggle.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/screenshot-lightbox.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/visual-variants.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/trust-sections.module.css', () => ({ default: {} }));
vi.mock('@/components/custom/landing/practical-sections.module.css', () => ({ default: {} }));

function renderLanding(config = landingConfig) {
  const container = document.createElement('div');
  container.innerHTML = renderToStaticMarkup(<LandingPage config={config} />);
  return container;
}

describe('PaidQuick landing configuration', () => {
  it('validates the configured composition, anchors, and pricing contract', () => {
    expect(landingConfigSchema.parse(landingConfig)).toEqual(landingConfig);
    const ids = landingConfig.sections.map((section) => section.id);
    expect(ids[0]).toBe('hero');
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of landingConfig.navigation) expect(ids).toContain(item.sectionId);

    const hero = landingConfig.sections.find((section) => section.type === 'hero');
    if (!hero) throw new Error('Expected the landing to have a hero.');
    expect(hero.title.trim().length).toBeGreaterThan(0);

    const pricing = landingConfig.sections.find((section) => section.type === 'pricing');
    if (pricing?.type === 'pricing') {
      expect(pricing.plans.map((plan) => plan.name)).toEqual(['Free', 'Pro']);
    }
  });

  it('rejects unsafe destinations and duplicate section anchors', () => {
    const config = structuredClone(landingConfig);
    for (const href of ['javascript:alert(1)', '//untrusted.example', '/\\untrusted.example']) {
      config.primaryAction.href = href;
      expect(landingConfigSchema.safeParse(config).success).toBe(false);
    }
    const duplicate = structuredClone(landingConfig);
    const first = duplicate.sections[0];
    const second = duplicate.sections[1];
    if (!first || !second) throw new Error('The landing needs at least two sections.');
    second.id = first.id;
    expect(landingConfigSchema.safeParse(duplicate).success).toBe(false);
  });
});

// The homepage itself is now the bespoke PaidQuickHome (covered by paidquick-home tests);
// the configurable landing composition is still exercised here on its own.
describe('configured landing page', () => {
  it('renders every configured section in order with one H1 without JavaScript', () => {
    const container = renderLanding();
    expect(container.querySelectorAll(`[data-landing="${landingConfig.id}"]`)).toHaveLength(1);
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    const hero = landingConfig.sections.find((section) => section.type === 'hero');
    expect(container.querySelector('h1')?.textContent).toBe(hero?.title);
    expect(
      [...container.querySelectorAll('section[data-section-id]')].map((section) => section.id),
    ).toEqual(landingConfig.sections.map((section) => section.id));
  });

  it('keeps every configured navigation anchor connected to visible content', () => {
    const container = renderLanding();
    for (const link of container.querySelectorAll('a[href^="#"]')) {
      expect(container.querySelector(link.getAttribute('href') ?? '')).not.toBeNull();
    }
  });
});
