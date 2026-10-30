// @polsia:user-owned — first-party TikTok and Meta attribution coverage.

import { describe, expect, it } from 'vitest';
import {
  attributionFromCookieHeader,
  attributionFromSearch,
  campaignAttributionMetadata,
  verifiedCampaignAttribution,
} from '@/lib/business/campaign-attribution';

describe('first-party campaign attribution', () => {
  it('recognizes TikTok UTM source and click identifiers on any route', () => {
    const attribution = attributionFromSearch(
      '?utm_source=TikTok&ttclid=syntheticClick789',
    );

    expect(verifiedCampaignAttribution(attribution)).toMatchObject({
      source: 'tiktok',
      method: 'ttclid',
      ttclid: 'syntheticClick789',
    });
    expect(campaignAttributionMetadata(attribution)).toMatchObject({
      source: 'tiktok',
      attribution_verified: true,
      attribution_method: 'ttclid',
    });
  });

  it('recognizes fbclid as Meta attribution', () => {
    const attribution = attributionFromSearch('?fbclid=syntheticMetaClick456');

    expect(verifiedCampaignAttribution(attribution)).toMatchObject({
      source: 'meta',
      method: 'fbclid',
      fbclid: 'syntheticMetaClick456',
    });
  });

  it('keeps unrecognized UTM values out of campaign totals', () => {
    const attribution = attributionFromSearch('?utm_source=newsletter');

    expect(verifiedCampaignAttribution(attribution)).toBeUndefined();
    expect(campaignAttributionMetadata(attribution)).toEqual({ utm_source: 'newsletter' });
  });

  it('rejects conflicting campaign signals and reads persisted first-party cookies', () => {
    expect(
      verifiedCampaignAttribution({ utmSource: 'meta', ttclid: 'syntheticClick789' }),
    ).toBeUndefined();

    const encoded = encodeURIComponent(
      JSON.stringify({ utmSource: 'tiktok', ttclid: 'syntheticClick789' }),
    );
    expect(attributionFromCookieHeader(`other=1; paidquick_attribution=${encoded}`)).toEqual({
      utmSource: 'tiktok',
      ttclid: 'syntheticClick789',
    });
  });
});
