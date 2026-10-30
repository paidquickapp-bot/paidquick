// @polsia:user-owned — admin analytics endpoint authorization coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  headers: vi.fn(),
  getProductEventReport: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ headers: routeMocks.headers }));
vi.mock('@/lib/auth', () => ({
  auth: { api: { getSession: routeMocks.getSession } },
}));
vi.mock('@/lib/business/product-events', () => ({
  getProductEventReport: routeMocks.getProductEventReport,
}));

import { GET } from '@/app/api/admin/analytics/route';

describe('admin analytics route', () => {
  beforeEach(() => {
    routeMocks.headers.mockResolvedValue(new Headers());
    routeMocks.getSession.mockReset();
    routeMocks.getProductEventReport.mockReset();
    routeMocks.getProductEventReport.mockResolvedValue({
      range: { from: '2026-09-07', to: '2026-10-06', timeZone: 'UTC' },
      daily: [],
      funnel: [
        { stage: 'visit', label: 'Visit', count: 0 },
        { stage: 'invoice_started', label: 'Invoice started', count: 0 },
        { stage: 'email_submitted', label: 'Email submitted', count: 0 },
        { stage: 'pdf_delivered', label: 'PDF delivered', count: 0 },
        { stage: 'trial_started', label: 'Pro trial started', count: 0 },
        { stage: 'paid', label: 'Paid', count: 0 },
      ],
    });
  });

  it('denies unauthenticated requests before reading the report', async () => {
    routeMocks.getSession.mockResolvedValue(null);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(routeMocks.getProductEventReport).not.toHaveBeenCalled();
  });

  it('denies signed-in non-admin users before reading the report', async () => {
    routeMocks.getSession.mockResolvedValue({ user: { role: 'user' } });

    const response = await GET();

    expect(response.status).toBe(403);
    expect(routeMocks.getProductEventReport).not.toHaveBeenCalled();
  });

  it('returns the persisted report to an admin', async () => {
    routeMocks.getSession.mockResolvedValue({ user: { role: 'admin' } });

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      range: { from: '2026-09-07', to: '2026-10-06', timeZone: 'UTC' },
      daily: [],
      funnel: [
        { stage: 'visit', label: 'Visit', count: 0 },
        { stage: 'invoice_started', label: 'Invoice started', count: 0 },
        { stage: 'email_submitted', label: 'Email submitted', count: 0 },
        { stage: 'pdf_delivered', label: 'PDF delivered', count: 0 },
        { stage: 'trial_started', label: 'Pro trial started', count: 0 },
        { stage: 'paid', label: 'Paid', count: 0 },
      ],
    });
    expect(routeMocks.getProductEventReport).toHaveBeenCalledOnce();
  });

  it('passes an inclusive UTC date range to the report builder', async () => {
    routeMocks.getSession.mockResolvedValue({ user: { role: 'admin' } });

    const response = await GET(
      new Request(
        'https://paidquick.test/api/admin/analytics?start=2026-10-01&end=2026-10-02',
      ),
    );

    expect(response.status).toBe(200);
    expect(routeMocks.getProductEventReport).toHaveBeenCalledWith({
      start: '2026-10-01',
      end: '2026-10-02',
    });
  });

  it('rejects an invalid or partial date range before reading events', async () => {
    routeMocks.getSession.mockResolvedValue({ user: { role: 'admin' } });

    const response = await GET(
      new Request('https://paidquick.test/api/admin/analytics?start=2026-10-03'),
    );

    expect(response.status).toBe(400);
    expect(routeMocks.getProductEventReport).not.toHaveBeenCalled();
  });
});
