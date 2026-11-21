// @polsia:user-owned — focused coverage for the first-party browser event boundary.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  getCampaignAttributionFromHeaders: vi.fn(() => undefined),
  getVisitorIdFromHeaders: vi.fn(() => undefined),
  recordProductEvent: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/require-auth', () => ({ getSessionUser: routeMocks.getSessionUser }));
vi.mock('@/lib/business/product-events', () => ({
  getCampaignAttributionFromHeaders: routeMocks.getCampaignAttributionFromHeaders,
  getVisitorIdFromHeaders: routeMocks.getVisitorIdFromHeaders,
  recordProductEvent: routeMocks.recordProductEvent,
}));

import { POST } from '@/app/api/product-events/route';

function request(body: unknown): Request {
  return new Request('https://paidquick.test/api/product-events', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function botRequest(body: unknown): Request {
  return new Request('https://paidquick.test/api/product-events', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'user-agent': 'ExampleBot/1.0',
    },
    body: JSON.stringify(body),
  });
}

describe('first-party product event route', () => {
  beforeEach(() => {
    routeMocks.getSessionUser.mockReset();
    routeMocks.recordProductEvent.mockReset();
    routeMocks.getSessionUser.mockResolvedValue({ id: 'user-1' });
    routeMocks.recordProductEvent.mockResolvedValue({ created: true });
  });

  it('resolves authenticated identity before persisting a browser milestone', async () => {
    const sequence: string[] = [];
    routeMocks.getSessionUser.mockImplementation(async () => {
      sequence.push('session');
      return { id: 'user-1' };
    });
    routeMocks.recordProductEvent.mockImplementation(async () => {
      sequence.push('event');
      return { created: true };
    });

    const response = await POST(request({ event: 'preview' }));

    expect(response.status).toBe(200);
    expect(sequence).toEqual(['session', 'event']);
    expect(routeMocks.recordProductEvent).toHaveBeenCalledWith({ event: 'preview' }, 'user-1');
  });

  it('persists anonymous invoice creation without creating an account record', async () => {
    routeMocks.getSessionUser.mockResolvedValue(null);

    const response = await POST(request({ event: 'preview' }));

    expect(response.status).toBe(200);
    expect(routeMocks.recordProductEvent).toHaveBeenCalledWith({ event: 'preview' }, undefined);
    expect(routeMocks.recordProductEvent).toHaveBeenCalledOnce();
  });

  it('rejects invalid events before persistence', async () => {
    const response = await POST(request({ event: 'not-an-event' }));

    expect(response.status).toBe(400);
    expect(routeMocks.getSessionUser).not.toHaveBeenCalled();
    expect(routeMocks.recordProductEvent).not.toHaveBeenCalled();
  });

  it('does not report acceptance when persistence fails', async () => {
    routeMocks.recordProductEvent.mockRejectedValueOnce(new Error('event write failed'));

    const response = await POST(request({ event: 'preview' }));

    expect(response.status).toBe(500);
  });

  it('passes the incoming user agent to telemetry classification', async () => {
    const response = await POST(
      botRequest({ event: 'page_view', visitorId: 'visitor_123', metadata: { landing_path: '/' } }),
    );

    expect(response.status).toBe(200);
    expect(routeMocks.recordProductEvent).toHaveBeenCalledWith(
      { event: 'page_view', visitorId: 'visitor_123', metadata: { landing_path: '/' } },
      'user-1',
      { userAgent: 'ExampleBot/1.0' },
    );
  });

  it('marks a browser with the QA-guest cookie as QA traffic', async () => {
    routeMocks.getSessionUser.mockResolvedValue(null);
    const response = await POST(
      new Request('https://paidquick.test/api/product-events', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: 'pq_qa=1' },
        body: JSON.stringify({ event: 'pdf_downloaded', visitorId: 'visitor_123' }),
      }),
    );

    expect(response.status).toBe(200);
    expect(routeMocks.recordProductEvent).toHaveBeenCalledWith(
      { event: 'pdf_downloaded', visitorId: 'visitor_123' },
      undefined,
      { qaGuest: true },
    );
  });
});
