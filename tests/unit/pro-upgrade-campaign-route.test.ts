// @polsia:user-owned — admin authorization and no-send preview coverage.
// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  createCampaign: vi.fn(),
  sendCampaign: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock('@/lib/business/pro-upgrade-campaign', () => ({
  createProUpgradeCampaign: mocks.createCampaign,
  sendReviewedProUpgradeCampaign: mocks.sendCampaign,
}));

import { GET, POST } from '@/app/api/admin/pro-upgrade-campaign/route';

const getCampaignPreview = GET as () => Promise<Response>;
const postCampaignAction = POST as (request: Request) => Promise<Response>;

const campaign = {
  campaignId: 'campaign-1',
  status: 'preview' as const,
  previewedAt: '2026-10-19T00:00:00.000Z',
  reviewedAt: null,
  completedAt: null,
  recipients: [],
  summary: { total: 0, eligible: 0, excluded: 0, suppressed: 0, sent: 0, failed: 0 },
};

function request(body: unknown): Request {
  return new Request('https://paidquick.test/api/admin/pro-upgrade-campaign', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('private Pro upgrade campaign route', () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.createCampaign.mockReset();
    mocks.sendCampaign.mockReset();
    mocks.createCampaign.mockResolvedValue(campaign);
    mocks.sendCampaign.mockResolvedValue({ ...campaign, status: 'completed' });
  });

  it('blocks unauthenticated and non-admin preview reads', async () => {
    mocks.getSession
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ user: { id: 'u1', role: 'user' } });

    expect((await getCampaignPreview()).status).toBe(401);
    expect((await getCampaignPreview()).status).toBe(403);
    expect(mocks.createCampaign).not.toHaveBeenCalled();
  });

  it('previews for an admin without calling the sender', async () => {
    mocks.getSession.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });

    const response = await getCampaignPreview();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(campaign);
    expect(mocks.createCampaign).toHaveBeenCalledWith({ adminUserId: 'admin-1' });
    expect(mocks.sendCampaign).not.toHaveBeenCalled();
  });

  it('requires an explicit reviewed send payload before authorizing delivery', async () => {
    mocks.getSession.mockResolvedValue({ user: { id: 'admin-1', role: 'admin' } });

    expect(
      (await postCampaignAction(request({ campaignId: 'campaign-1', reviewed: false }))).status,
    ).toBe(400);
    expect(mocks.sendCampaign).not.toHaveBeenCalled();

    const response = await postCampaignAction(
      request({ campaignId: 'campaign-1', reviewed: true }),
    );
    expect(response.status).toBe(200);
    expect(mocks.sendCampaign).toHaveBeenCalledWith({
      campaignId: 'campaign-1',
      adminUserId: 'admin-1',
    });
  });
});
