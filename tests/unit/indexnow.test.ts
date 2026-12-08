// @polsia:user-owned — IndexNow key file and request payload.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildPayload,
  INDEXNOW_HOST,
  INDEXNOW_KEY,
  normalizeUrls,
  urlsFromSitemap,
} from '../../scripts/indexnow-ping.mjs';

describe('IndexNow', () => {
  it('ships a key file whose name and content match the key', () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/);
    const file = path.join(process.cwd(), 'public', `${INDEXNOW_KEY}.txt`);
    expect(readFileSync(file, 'utf8').trim()).toBe(INDEXNOW_KEY);
  });

  it('turns paths into absolute www URLs and rejects other hosts', () => {
    expect(
      normalizeUrls([
        '/invoice-template/drywall',
        'https://paidquickapp.com/es/plantilla-factura/drywall',
        '/invoice-template/drywall#faq',
      ]),
    ).toEqual([
      'https://www.paidquickapp.com/invoice-template/drywall',
      'https://www.paidquickapp.com/es/plantilla-factura/drywall',
    ]);
    expect(() => normalizeUrls(['https://example.com/page'])).toThrow();
  });

  it('builds the payload IndexNow expects', () => {
    const payload = buildPayload(['https://www.paidquickapp.com/invoice']);
    expect(payload).toEqual({
      host: INDEXNOW_HOST,
      key: INDEXNOW_KEY,
      keyLocation: `https://www.paidquickapp.com/${INDEXNOW_KEY}.txt`,
      urlList: ['https://www.paidquickapp.com/invoice'],
    });
    expect(() => buildPayload([])).toThrow();
  });

  it('reads sitemap locations', () => {
    expect(
      urlsFromSitemap(
        '<urlset><url><loc>https://www.paidquickapp.com/</loc></url><url><loc> https://www.paidquickapp.com/pro </loc></url></urlset>',
      ),
    ).toEqual(['https://www.paidquickapp.com/', 'https://www.paidquickapp.com/pro']);
  });
});
