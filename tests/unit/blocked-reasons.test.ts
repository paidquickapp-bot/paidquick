// Admin breakdown of why Download was blocked (reason codes on download_blocked events).
import { describe, expect, it } from 'vitest';
import { buildBlockedReasons } from '@/lib/business/product-events-report';

describe('buildBlockedReasons', () => {
  it('counts every reason code on download_blocked events only', () => {
    expect(
      buildBlockedReasons([
        { eventName: 'download_blocked', metadata: { reason: 'client,price' } },
        { eventName: 'download_blocked', metadata: { reason: 'client' } },
        { eventName: 'download_blocked', metadata: { reason: 'example_price' } },
        { eventName: 'download_blocked', metadata: {} },
        { eventName: 'pdf_downloaded', metadata: { reason: 'client' } },
      ]),
    ).toEqual({ client: 2, price: 1, example_price: 1, unknown: 1 });
  });
});
