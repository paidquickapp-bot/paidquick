// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  findMany: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock('@/lib/db', () => ({ prisma: { qaEmailLog: { findMany: mocks.findMany } } }));

import { GET } from '@/app/api/admin/qa-emails/route';

describe('GET /api/admin/qa-emails', () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.findMany.mockReset();
  });

  it('returns captured message content to an admin session', async () => {
    mocks.getSession.mockResolvedValue({ user: { role: 'user,admin' } });
    mocks.findMany.mockResolvedValue([
      {
        id: 'email-1',
        recipient: 'qa-user@example.invalid',
        subject: 'QA subject',
        sentAt: new Date('2026-10-22T12:00:00.000Z'),
        htmlBody: '<p>Full HTML</p>',
        textBody: 'Full text',
        qaAccountKind: 'user',
        links: [{ label: 'View invoice', url: 'https://paidquickapp.com/invoice/qa' }],
        pdfLinks: [],
      },
    ]);

    const response = await GET(new Request('https://paidquickapp.com/api/admin/qa-emails'));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.items[0]).toMatchObject({
      recipient: 'qa-user@example.invalid',
      subject: 'QA subject',
      htmlBody: '<p>Full HTML</p>',
      textBody: 'Full text',
    });
    expect(mocks.findMany).toHaveBeenCalledOnce();
  });

  it('denies an authenticated non-admin before reading email data', async () => {
    mocks.getSession.mockResolvedValue({ user: { role: 'user' } });

    const response = await GET(new Request('https://paidquickapp.com/api/admin/qa-emails'));

    expect(response.status).toBe(403);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it('returns 401 when no session exists', async () => {
    mocks.getSession.mockResolvedValue(null);

    const response = await GET(new Request('https://paidquickapp.com/api/admin/qa-emails'));

    expect(response.status).toBe(401);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });
});
