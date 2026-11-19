// @polsia:user-owned — "Start from a trade" items come from the trade template catalog.
import { describe, expect, it } from 'vitest';
import { invoiceTemplatePages, invoiceTemplateSlugs } from '@/lib/business/invoice-template-pages';
import {
  buildTradeStarterLines,
  parseCatalogExample,
  translateTradeStarterDescription,
} from '@/lib/business/trade-starter-kits';
import { TRADE_STARTER_OPTIONS } from '@/lib/business/trade-starter-options';

describe('parseCatalogExample', () => {
  it('reads quantity and rate from fixed examples', () => {
    expect(parseCatalogExample('2 visits × $55.00 = $110.00')).toEqual({
      quantity: '2',
      rate: '55.00',
    });
    expect(parseCatalogExample('4 cubic yards × $48.00 = $192.00')).toEqual({
      quantity: '4',
      rate: '48.00',
    });
  });

  it('uses the low end of a range with quantity 1', () => {
    expect(parseCatalogExample('Example range: 1 visit × $125–$250')).toEqual({
      quantity: '1',
      rate: '125.00',
    });
    expect(parseCatalogExample('Rango de ejemplo: 4 visitas × $120–$260')).toEqual({
      quantity: '1',
      rate: '120.00',
    });
  });

  it('falls back to an empty rate when there is no price', () => {
    expect(parseCatalogExample('Ask for a quote')).toEqual({ quantity: '1', rate: '' });
  });
});

describe('trade starter kits', () => {
  it('offers every catalog trade, most common first', () => {
    expect(TRADE_STARTER_OPTIONS.slice(0, 6).map((option) => option.slug)).toEqual([
      'lawn-care',
      'pressure-washing',
      'cleaning',
      'handyman',
      'painting',
      'landscaping',
    ]);
    expect(new Set(TRADE_STARTER_OPTIONS.map((option) => option.slug))).toEqual(
      new Set(invoiceTemplateSlugs),
    );
    for (const option of TRADE_STARTER_OPTIONS) {
      expect(option.en).toBe(invoiceTemplatePages[option.slug].trade);
    }
  });

  it('builds editable lines with a price for every catalog item, in both languages', () => {
    for (const option of TRADE_STARTER_OPTIONS) {
      const english = buildTradeStarterLines(option.slug, 'en');
      const spanish = buildTradeStarterLines(option.slug, 'es');
      expect(english.length).toBe(invoiceTemplatePages[option.slug].lineItems.length);
      expect(spanish.length).toBe(english.length);
      for (const line of [...english, ...spanish]) {
        expect(line.description.length).toBeGreaterThan(0);
        expect(Number(line.quantity)).toBeGreaterThan(0);
        expect(Number(line.rate)).toBeGreaterThan(0);
      }
    }
    expect(buildTradeStarterLines('lawn-care', 'en')[0]).toEqual({
      description: 'Biweekly mowing service',
      quantity: '2',
      rate: '55.00',
    });
    expect(buildTradeStarterLines('lawn-care', 'es')[0]?.description).toBe(
      'Corte de césped cada dos semanas',
    );
  });
});

describe('translateTradeStarterDescription', () => {
  it('switches untouched trade lines between Spanish and English', () => {
    const es = buildTradeStarterLines('painting', 'es');
    const en = buildTradeStarterLines('painting', 'en');
    expect(es.length).toBeGreaterThan(0);
    es.forEach((line, index) => {
      expect(translateTradeStarterDescription(line.description, 'en')).toBe(en[index]?.description);
      expect(translateTradeStarterDescription(en[index]?.description ?? '', 'es')).toBe(
        line.description,
      );
    });
  });

  it('leaves typed or edited descriptions alone', () => {
    expect(translateTradeStarterDescription('Pintura de sala y cocina', 'en')).toBeNull();
    expect(translateTradeStarterDescription('', 'en')).toBeNull();
    const [first] = buildTradeStarterLines('painting', 'es');
    expect(translateTradeStarterDescription(`${first?.description} extra`, 'en')).toBeNull();
  });

  it('keeps a line already in the target language', () => {
    const [first] = buildTradeStarterLines('lawn-care', 'en');
    expect(translateTradeStarterDescription(first?.description ?? '', 'en')).toBe(
      first?.description,
    );
  });
});
