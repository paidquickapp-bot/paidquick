// @polsia:user-owned — "Why I built PaidQuick" founder block: William's approved wording, word for word.

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import {
  FOUNDER_PHOTO_SRC,
  FOUNDER_STORY_COPY,
  FounderStory,
} from '@/components/custom/founder-story';

const APPROVED_EN =
  'I hire painters, handymen and lawn care crews for my properties. I kept losing track of estimates, change orders, deposits and who still owed what. So I built PaidQuick to keep both sides in one place, and the invoice is free.';
const APPROVED_ES =
  'Contrato pintores, handymen y cuadrillas de jardinería para mis propiedades. Perdía la cuenta de los presupuestos, las órdenes de cambio, los depósitos y quién todavía debía qué. Por eso creé PaidQuick, para tener ambos lados en un solo lugar, y la factura es gratis.';

describe('FounderStory', () => {
  it('keeps the approved English and Spanish text word for word', () => {
    expect(FOUNDER_STORY_COPY.en.paragraphs.join(' ')).toBe(APPROVED_EN);
    expect(FOUNDER_STORY_COPY.es.paragraphs.join(' ')).toBe(APPROVED_ES);
  });

  it('renders the English block with photo, heading and name', () => {
    const html = renderToStaticMarkup(<FounderStory language="en" />);
    expect(html).toContain('Why I built PaidQuick');
    expect(html).toContain('William Wallace, founder');
    expect(html).toContain(encodeURIComponent(FOUNDER_PHOTO_SRC));
    expect(html).toContain('lang="en"');
    for (const paragraph of FOUNDER_STORY_COPY.en.paragraphs) expect(html).toContain(paragraph);
  });

  it('renders the Spanish block', () => {
    const html = renderToStaticMarkup(<FounderStory language="es" />);
    expect(html).toContain('Por qué creé PaidQuick');
    expect(html).toContain('William Wallace, fundador');
    expect(html).toContain('lang="es"');
  });
});
