// @polsia:user-owned — private admin preview and explicitly authorized campaign send.
import 'server-only';

import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import {
  createProUpgradeCampaign,
  sendReviewedProUpgradeCampaign,
} from '@/lib/business/pro-upgrade-campaign';
import {
  campaignSendRequestSchema,
  proUpgradeCampaignSchema,
} from '@/lib/contracts/pro-upgrade-campaign';

export const dynamic = 'force-dynamic';

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  if (session.user.role !== 'admin') {
    return { response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { userId: session.user.id };
}

export async function GET() {
  const access = await requireAdmin();
  if ('response' in access) return access.response;
  try {
    const campaign = await createProUpgradeCampaign({ adminUserId: access.userId });
    return NextResponse.json(proUpgradeCampaignSchema.parse(campaign));
  } catch {
    return NextResponse.json(
      { error: 'Could not build the Pro upgrade campaign preview.' },
      { status: 502 },
    );
  }
}

export async function POST(request: Request) {
  const access = await requireAdmin();
  if ('response' in access) return access.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid campaign send request.' }, { status: 400 });
  }
  const parsed = campaignSendRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Review the complete recipient list and confirm the explicit send action.' },
      { status: 400 },
    );
  }

  try {
    const campaign = await sendReviewedProUpgradeCampaign({
      campaignId: parsed.data.campaignId,
      adminUserId: access.userId,
    });
    return NextResponse.json(proUpgradeCampaignSchema.parse(campaign));
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'Campaign not found.') {
      return NextResponse.json({ error: message }, { status: 404 });
    }
    if (message.includes('already been sent') || message.includes('in progress')) {
      return NextResponse.json({ error: message }, { status: 409 });
    }
    if (message.includes('Only the admin')) {
      return NextResponse.json({ error: message }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'The Pro upgrade campaign could not be sent.' },
      { status: 502 },
    );
  }
}
