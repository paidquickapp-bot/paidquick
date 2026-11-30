// @polsia:user-owned — first-party click attribution captured from landing URLs.

export const CAMPAIGN_ATTRIBUTION_COOKIE = 'paidquick_attribution';
export const CAMPAIGN_ATTRIBUTION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90;

export type CampaignSource = 'tiktok' | 'meta';

export type CampaignAttribution = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  ttclid?: string;
  fbclid?: string;
  /** Google Ads click id (auto-tagging). Recorded, not used for TikTok/Meta verification. */
  gclid?: string;
  /** Google Ads click ids used instead of gclid on iOS app/web traffic. Recorded only. */
  gbraid?: string;
  wbraid?: string;
};

export type VerifiedCampaignAttribution = CampaignAttribution & {
  source: CampaignSource;
  method: 'utm_source' | 'ttclid' | 'fbclid';
};

function cleanValue(value: string | null, maxLength: number): string | undefined {
  const cleaned = value?.trim();
  if (!cleaned || cleaned.length > maxLength || /\S+@\S+\.\S+/.test(cleaned)) return undefined;
  return /^[A-Za-z0-9._~:/|+ -]+$/.test(cleaned) ? cleaned : undefined;
}

export function verifiedCampaignAttribution(
  attribution: CampaignAttribution | undefined,
): VerifiedCampaignAttribution | undefined {
  if (!attribution) return undefined;
  const utmSource = attribution.utmSource?.trim().toLowerCase();
  const utmSourceIsTikTok = utmSource === 'tiktok';
  const utmSourceIsMeta = ['meta', 'facebook', 'instagram', 'fb'].includes(utmSource ?? '');
  const hasTikTokClick = Boolean(attribution.ttclid);
  const hasMetaClick = Boolean(attribution.fbclid);

  if (hasTikTokClick && hasMetaClick) return undefined;
  if (hasTikTokClick && utmSourceIsMeta) return undefined;
  if (hasMetaClick && utmSourceIsTikTok) return undefined;

  if (hasTikTokClick) return { ...attribution, source: 'tiktok', method: 'ttclid' };
  if (hasMetaClick) return { ...attribution, source: 'meta', method: 'fbclid' };
  if (utmSourceIsTikTok) return { ...attribution, source: 'tiktok', method: 'utm_source' };
  if (utmSourceIsMeta) return { ...attribution, source: 'meta', method: 'utm_source' };
  return undefined;
}

export function attributionFromSearch(search: string): CampaignAttribution | undefined {
  const params = new URLSearchParams(search);
  const utmSource = cleanValue(params.get('utm_source'), 128);
  const utmMedium = cleanValue(params.get('utm_medium'), 128);
  const utmCampaign = cleanValue(params.get('utm_campaign'), 128);
  const utmContent = cleanValue(params.get('utm_content'), 128);
  const utmTerm = cleanValue(params.get('utm_term'), 128);
  const ttclid = cleanValue(params.get('ttclid'), 256);
  const fbclid = cleanValue(params.get('fbclid'), 256);
  const gclid = cleanValue(params.get('gclid'), 256);
  const gbraid = cleanValue(params.get('gbraid'), 256);
  const wbraid = cleanValue(params.get('wbraid'), 256);
  const attribution: CampaignAttribution = {
    ...(utmSource ? { utmSource } : {}),
    ...(utmMedium ? { utmMedium } : {}),
    ...(utmCampaign ? { utmCampaign } : {}),
    ...(utmContent ? { utmContent } : {}),
    ...(utmTerm ? { utmTerm } : {}),
    ...(ttclid ? { ttclid } : {}),
    ...(fbclid ? { fbclid } : {}),
    ...(gclid ? { gclid } : {}),
    ...(gbraid ? { gbraid } : {}),
    ...(wbraid ? { wbraid } : {}),
  };
  return Object.keys(attribution).length > 0 ? attribution : undefined;
}

export function attributionFromCookieHeader(cookieHeader: string): CampaignAttribution | undefined {
  const cookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${CAMPAIGN_ATTRIBUTION_COOKIE}=`));
  if (!cookie) return undefined;

  try {
    const value: unknown = JSON.parse(decodeURIComponent(cookie.slice(cookie.indexOf('=') + 1)));
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
    const record = value as Record<string, unknown>;
    const utmSource =
      typeof record.utmSource === 'string' ? cleanValue(record.utmSource, 128) : undefined;
    const utmMedium =
      typeof record.utmMedium === 'string' ? cleanValue(record.utmMedium, 128) : undefined;
    const utmCampaign =
      typeof record.utmCampaign === 'string' ? cleanValue(record.utmCampaign, 128) : undefined;
    const utmContent =
      typeof record.utmContent === 'string' ? cleanValue(record.utmContent, 128) : undefined;
    const utmTerm =
      typeof record.utmTerm === 'string' ? cleanValue(record.utmTerm, 128) : undefined;
    const ttclid = typeof record.ttclid === 'string' ? cleanValue(record.ttclid, 256) : undefined;
    const fbclid = typeof record.fbclid === 'string' ? cleanValue(record.fbclid, 256) : undefined;
    const gclid = typeof record.gclid === 'string' ? cleanValue(record.gclid, 256) : undefined;
    const gbraid = typeof record.gbraid === 'string' ? cleanValue(record.gbraid, 256) : undefined;
    const wbraid = typeof record.wbraid === 'string' ? cleanValue(record.wbraid, 256) : undefined;
    const attribution: CampaignAttribution = {
      ...(utmSource ? { utmSource } : {}),
      ...(utmMedium ? { utmMedium } : {}),
      ...(utmCampaign ? { utmCampaign } : {}),
      ...(utmContent ? { utmContent } : {}),
      ...(utmTerm ? { utmTerm } : {}),
      ...(ttclid ? { ttclid } : {}),
      ...(fbclid ? { fbclid } : {}),
      ...(gclid ? { gclid } : {}),
      ...(gbraid ? { gbraid } : {}),
      ...(wbraid ? { wbraid } : {}),
    };
    return Object.values(attribution).some(Boolean) ? attribution : undefined;
  } catch {
    return undefined;
  }
}

export function campaignAttributionMetadata(
  attribution: CampaignAttribution | undefined,
): Record<string, string | boolean> {
  const metadata: Record<string, string | boolean> = {};
  const verified = verifiedCampaignAttribution(attribution);
  if (verified) {
    metadata.source = verified.source;
    metadata.attribution_verified = true;
    metadata.attribution_method = verified.method;
  }
  const values: Array<[string, string | undefined]> = [
    ['utm_source', attribution?.utmSource],
    ['utm_medium', attribution?.utmMedium],
    ['utm_campaign', attribution?.utmCampaign],
    ['utm_content', attribution?.utmContent],
    ['utm_term', attribution?.utmTerm],
    ['ttclid', attribution?.ttclid],
    ['fbclid', attribution?.fbclid],
    ['gclid', attribution?.gclid],
    ['gbraid', attribution?.gbraid],
    ['wbraid', attribution?.wbraid],
  ];
  for (const [key, value] of values) {
    if (value) metadata[key] = value;
  }
  return metadata;
}

/** Persist the first campaign signal so signup and later trial events inherit it. */
/**
 * First touch wins, except a paid ad click replaces an earlier organic visit: a TikTok/Meta click
 * id (verified), or a Google Ads click (gclid) when nothing verified or Google is stored yet.
 */
export function shouldReplaceCampaignAttribution(
  current: CampaignAttribution | undefined,
  incoming: CampaignAttribution,
): boolean {
  if (verifiedCampaignAttribution(current)) return false;
  if (!current?.utmSource && !current?.gclid) return true;
  if (verifiedCampaignAttribution(incoming)) return true;
  return Boolean(incoming.gclid) && !current.gclid;
}

export function captureCampaignAttribution(search: string): void {
  if (typeof document === 'undefined') return;
  const incoming = attributionFromSearch(search);
  if (!incoming) return;

  const current = attributionFromCookieHeader(document.cookie);
  if (!shouldReplaceCampaignAttribution(current, incoming)) return;

  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    const value = encodeURIComponent(JSON.stringify(incoming));
    document.cookie = `${CAMPAIGN_ATTRIBUTION_COOKIE}=${value}; Path=/; Max-Age=${CAMPAIGN_ATTRIBUTION_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
  } catch {
    // Attribution is best effort and must never block a landing page.
  }
}

/**
 * Which social app's in-app browser opened the page. Organic taps (TikTok bio or video link,
 * Facebook group post, Instagram) usually arrive with no click id and no referrer, so the
 * app's user-agent marker is the only signal they came from that app.
 */
export function inAppBrowserSource(userAgent: string | null | undefined): string | undefined {
  if (!userAgent) return undefined;
  if (/musical_ly|bytedancewebview|trill_|tiktok/i.test(userAgent)) return 'app:tiktok';
  if (/instagram/i.test(userAgent)) return 'app:instagram';
  if (/fban|fbav|fb_iab|fbios|messenger/i.test(userAgent)) return 'app:facebook';
  if (/snapchat/i.test(userAgent)) return 'app:snapchat';
  if (/\bline\//i.test(userAgent)) return 'app:line';
  return undefined;
}
