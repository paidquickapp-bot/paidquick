// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  hasProEntitlement: vi.fn(),
  getInvoicePdfUsage: vi.fn(),
  usageByIdentity: new Map<string, number>(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/require-auth', () => ({ getSessionUser: mocks.getSessionUser }));
vi.mock('@/lib/business/pro-access', () => ({
  hasProEntitlement: mocks.hasProEntitlement,
}));
vi.mock('@/lib/business/invoice-pdf-usage', () => ({
  getInvoicePdfUsage: mocks.getInvoicePdfUsage,
  invoiceUsageIdentityForEmail: (email: string) => `email:${email}`,
  invoiceUsageIdentityForUser: (userId: string) => `user:${userId}`,
  normalizeInvoiceUsageEmail: (email: string) => email.trim().toLowerCase(),
}));

import { GET, POST } from '@/app/api/invoice-usage/route';

describe('invoice PDF usage lookup', () => {
  beforeEach(() => {
    mocks.getSessionUser.mockReset();
    mocks.hasProEntitlement.mockReset();
    mocks.getInvoicePdfUsage.mockReset();
    mocks.usageByIdentity.clear();
    mocks.getSessionUser.mockResolvedValue(null);
    mocks.hasProEntitlement.mockResolvedValue(false);
    mocks.getInvoicePdfUsage.mockImplementation(
      async ({ identityKey }: { identityKey: string }) => {
        const used = mocks.usageByIdentity.get(identityKey) ?? 0;
        return {
          limit: 3,
          used,
          reserved: 0,
          remaining: Math.max(0, 3 - used),
          periodKey: '2026-10',
        };
      },
    );
  });

  it('reports unlimited free invoice PDFs for guests', async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      activePro: false,
      limit: null,
      used: 0,
      remaining: null,
      periodKey: null,
    });
  });

  it('looks up delivered PDF usage for the normalized recipient email', async () => {
    mocks.usageByIdentity.set('email:person@example.test', 1);

    const response = await POST(
      new Request('https://paidquick.test/api/invoice-usage', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: '  Person@Example.Test  ' }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      activePro: false,
      limit: null,
      used: 1,
      remaining: null,
      periodKey: '2026-10',
    });
    expect(mocks.getInvoicePdfUsage).toHaveBeenCalledWith({
      identityKey: 'email:person@example.test',
    });
  });

  it('never reports a free limit, even after many PDFs this month', async () => {
    mocks.usageByIdentity.set('email:person@example.test', 3);

    const response = await POST(
      new Request('https://paidquick.test/api/invoice-usage', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'person@example.test' }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ limit: null, used: 3, remaining: null });
  });

  it('returns unlimited invoice usage for a signed-in Pro entitlement', async () => {
    mocks.getSessionUser.mockResolvedValue({ id: 'qa-user-1', email: 'qa@example.test' });
    mocks.hasProEntitlement.mockResolvedValue(true);

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      activePro: true,
      limit: null,
      used: 0,
      remaining: null,
      periodKey: null,
    });
    expect(mocks.getInvoicePdfUsage).not.toHaveBeenCalled();
  });

  it('keeps Pro entitlement when a signed-in lookup includes a recipient email', async () => {
    mocks.getSessionUser.mockResolvedValue({ id: 'qa-user-1', email: 'qa@example.test' });
    mocks.hasProEntitlement.mockResolvedValue(true);

    const response = await POST(
      new Request('https://paidquick.test/api/invoice-usage', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'client@example.test' }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      activePro: true,
      limit: null,
      used: 0,
      remaining: null,
      periodKey: null,
    });
    expect(mocks.getInvoicePdfUsage).not.toHaveBeenCalled();
  });

  it('reports signed-in Free usage on the user identity without a limit', async () => {
    mocks.getSessionUser.mockResolvedValue({ id: 'free-user-1', email: 'free@example.test' });
    mocks.getInvoicePdfUsage.mockResolvedValue({
      limit: 3,
      used: 3,
      reserved: 0,
      remaining: 0,
      periodKey: '2026-10',
    });

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      activePro: false,
      limit: null,
      used: 3,
      remaining: null,
    });
    expect(mocks.getInvoicePdfUsage).toHaveBeenCalledWith({
      identityKey: 'user:free-user-1',
      userId: 'free-user-1',
    });
  });

  it('rejects an invalid email without looking up a different recipient', async () => {
    const response = await POST(
      new Request('https://paidquick.test/api/invoice-usage', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email' }),
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.getInvoicePdfUsage).not.toHaveBeenCalled();
  });
});
