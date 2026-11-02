// @polsia:user-owned
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import HomePage from '@/app/(setup)/page';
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
  it('validates the requested composition, order, anchors, and pricing contract', () => {
    expect(landingConfigSchema.parse(landingConfig)).toEqual(landingConfig);
    expect(landingConfig.sections.map((section) => section.id)).toEqual([
      'hero',
      'pay-now',
      'features',
      'how-it-works',
      'demo',
      'pricing',
      'faq',
      'contact',
    ]);
    expect(landingConfig.navigation).toEqual([
      { label: 'Features', sectionId: 'features' },
      { label: 'How it works', sectionId: 'how-it-works' },
      { label: 'Demo', sectionId: 'demo' },
      { label: 'Pricing', sectionId: 'pricing' },
      { label: 'FAQ', sectionId: 'faq' },
    ]);

    const hero = landingConfig.sections.find((section) => section.type === 'hero');
    if (!hero) throw new Error('Expected the landing to have a hero.');
    expect(hero.title).toBe('Start with a free invoice. Upgrade when clients are ready to pay.');
    expect(hero.description).toBe(
      'Create a professional invoice at no cost, then upgrade to Pro when you want clients to tap Pay and open your Cash App, Venmo, PayPal or Zelle. The money goes straight to you, and PaidQuick charges no fees.',
    );
    expect(hero.media?.src).toBe('/landing/paidquick-invoice-hero-crop.png');

    const payNow = landingConfig.sections.find((section) => section.type === 'pay-now');
    if (!payNow) throw new Error('Expected a Pay Now section.');
    expect(payNow.desktopMedia.src).toBe('/landing/paidquick-hosted-invoice-pay-now-crop.png');
    expect(payNow.phoneMedia.src).toBe('/landing/paidquick-hosted-invoice-phone-crop.png');
    expect(payNow.disclaimer).toContain('does not process or collect client funds');

    expect(landingConfig.sections.some((section) => section.type === 'comparison')).toBe(false);

    const pricing = landingConfig.sections.find((section) => section.type === 'pricing');
    expect(pricing?.type).toBe('pricing');
    if (pricing?.type === 'pricing') {
      expect(pricing.plans.map((plan) => plan.name)).toEqual(['Free', 'Pro']);
      expect(pricing.plans[1]?.billing).toMatchObject({
        monthly: { price: '$5' },
        annual: { price: '$39' },
        savings: 'Save 35% vs monthly ($60 vs $39).',
      });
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

describe('configured home page', () => {
  it('renders the requested order, real captures, workflow stages, and one H1 without JavaScript', () => {
    const container = document.createElement('div');
    container.innerHTML = renderToStaticMarkup(<HomePage />);
    expect(container.querySelectorAll(`main [data-landing="${landingConfig.id}"]`)).toHaveLength(1);
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.querySelector('h1')?.textContent).toBe(
      'Start with a free invoice. Upgrade when clients are ready to pay.',
    );
    expect(
      [...container.querySelectorAll('section[data-section-id]')].map((section) => section.id),
    ).toEqual(landingConfig.sections.map((section) => section.id));
    expect(container.querySelector('#pay-now h2')?.textContent).toBe(
      'Your client taps Pay. You get paid directly.',
    );
    expect(
      container.querySelector('img[src="/landing/paidquick-invoice-hero-crop.png"]'),
    ).not.toBeNull();
    expect(
      container.querySelectorAll('img[src="/landing/paidquick-hosted-invoice-pay-now-crop.png"]'),
    ).not.toHaveLength(0);
    expect(
      container.querySelector('img[src="/landing/paidquick-dashboard-crop.png"]'),
    ).not.toBeNull();
    expect(container.textContent).toContain('Create invoice');
    expect(container.textContent).toContain('Send / export');
    expect(container.textContent).toContain('Client taps Pay Now');
    expect(container.textContent).toContain('Payment reported');
    expect(container.textContent).not.toContain('Not compared in this snapshot');
    expect(
      container.querySelectorAll('[aria-label^="Open full-size image:"]').length,
    ).toBeGreaterThanOrEqual(5);
    expect(container.querySelector('a[href="/pro?plan=monthly"]')).not.toBeNull();
    expect(container.textContent).toContain('Clients pay you in one tap from the invoice');
    expect(container.textContent).not.toContain(
      'Online estimates with client approval and optional deposits',
    );
    expect(container.textContent).not.toContain(
      'One-click conversion from accepted estimate to hosted invoice',
    );
    expect(container.querySelector('a[href="/invoice"]')).not.toBeNull();
    expect(container.querySelector('#landing-footer')).not.toBeNull();
  });

  it('keeps every configured navigation anchor connected to visible content', () => {
    const container = renderLanding();
    for (const link of container.querySelectorAll('a[href^="#"]')) {
      expect(container.querySelector(link.getAttribute('href') ?? '')).not.toBeNull();
    }
    expect(container.querySelectorAll('[data-section-id="pay-now"]')).toHaveLength(1);
    expect(container.textContent).toContain('PaidQuick does not process or collect client funds');
  });
});
