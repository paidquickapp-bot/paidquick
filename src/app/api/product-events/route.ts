// @polsia:user-owned — anonymous/client telemetry write boundary.

import 'server-only';

import { logApiFailure } from '@/lib/business/api-reliability';
import {
  campaignAttributionMetadata,
  inAppBrowserSource,
} from '@/lib/business/campaign-attribution';
import {
  getCampaignAttributionFromHeaders,
  getVisitorIdFromHeaders,
  recordProductEvent,
} from '@/lib/business/product-events';
import { isQaGuestFromHeaders } from '@/lib/business/qa-guest';
import {
  productEventAcceptedSchema,
  productEventBrowserRequestSchema,
  productEventRequestSchema,
} from '@/lib/contracts/product-events';
import { getSessionUser } from '@/lib/require-auth';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const browserEvent = productEventBrowserRequestSchema.safeParse(body);
  const signupEvent = browserEvent.success ? null : productEventRequestSchema.safeParse(body);
  const event = browserEvent.success
    ? browserEvent.data
    : signupEvent?.success && signupEvent.data.event === 'signup'
      ? signupEvent.data
      : null;
  if (!event) {
    return Response.json({ error: 'Invalid product event' }, { status: 400 });
  }

  try {
    const user = await getSessionUser();
    if (event.event === 'signup' && !user) {
      return Response.json(
        { error: 'A signed-in account is required to record signup.' },
        { status: 401 },
      );
    }
    const browserMetadata = { ...(event.metadata ?? {}) };
    delete browserMetadata.source;
    delete browserMetadata.attribution_verified;
    delete browserMetadata.attribution_method;
    delete browserMetadata.utm_source;
    const trustedAttribution = campaignAttributionMetadata(
      getCampaignAttributionFromHeaders(request.headers),
    );
    const appSource = inAppBrowserSource(request.headers.get('user-agent'));
    if (appSource) browserMetadata.referrer = appSource;
    const metadata = { ...browserMetadata, ...trustedAttribution };
    const trustedEvent = {
      ...event,
      ...(Object.keys(metadata).length > 0 ? { metadata } : {}),
    };
    const userAgent = request.headers.get('user-agent');
    const visitorId = getVisitorIdFromHeaders(request.headers);
    const context = {
      ...(visitorId ? { visitorId } : {}),
      ...(userAgent ? { userAgent } : {}),
      ...(isQaGuestFromHeaders(request.headers) ? { qaGuest: true } : {}),
    };
    if (Object.keys(context).length > 0) {
      await recordProductEvent(trustedEvent, user?.id, context);
    } else {
      await recordProductEvent(trustedEvent, user?.id);
    }
    return Response.json(productEventAcceptedSchema.parse({ accepted: true, event: event.event }));
  } catch (error) {
    logApiFailure('product-events.post', error);
    return Response.json({ error: 'Could not record product event' }, { status: 500 });
  }
}
