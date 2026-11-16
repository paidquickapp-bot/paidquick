// @polsia:user-owned — a Google Ads click (gclid) replaces an earlier organic visit, like TikTok/Meta clicks.
import { describe, expect, it } from 'vitest';
import {
  attributionFromSearch,
  shouldReplaceCampaignAttribution,
} from '@/lib/business/campaign-attribution';

function from(search: string) {
  const attribution = attributionFromSearch(search);
  if (!attribution) throw new Error(`no attribution in ${search}`);
  return attribution;
}

describe('campaign attribution: Google Ads clicks', () => {
  it('stores the first visit when nothing is stored', () => {
    expect(shouldReplaceCampaignAttribution(undefined, from('?utm_source=fbgroup'))).toBe(true);
  });

  it('keeps the first organic visit against a later organic visit', () => {
    expect(
      shouldReplaceCampaignAttribution(from('?utm_source=fbgroup'), from('?utm_source=linkedin')),
    ).toBe(false);
  });

  it('lets a later Google Ads click replace an earlier organic or test visit', () => {
    expect(
      shouldReplaceCampaignAttribution(
        from('?utm_source=google&utm_medium=cpc&utm_campaign=qa-test'),
        from('?gclid=test-pe-1'),
      ),
    ).toBe(true);
  });

  it('keeps the first Google click against a later Google click or organic visit', () => {
    const google = from('?gclid=first-click');
    expect(shouldReplaceCampaignAttribution(google, from('?gclid=second-click'))).toBe(false);
    expect(shouldReplaceCampaignAttribution(google, from('?utm_source=fbgroup'))).toBe(false);
  });

  it('never replaces a verified TikTok or Meta click', () => {
    expect(
      shouldReplaceCampaignAttribution(from('?utm_source=tiktok&ttclid=abc'), from('?gclid=x')),
    ).toBe(false);
  });
});
