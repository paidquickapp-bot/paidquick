// @polsia:user-owned — saved-service API validation, persistence, and scoping coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  create: vi.fn(),
  findMany: vi.fn(),
  findFirst: vi.fn(),
  requireProAccess: vi.fn(),
  updateMany: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/pro-access', () => ({
  requireProAccess: routeMocks.requireProAccess,
}));
vi.mock('@/lib/db', () => ({
  prisma: {
    savedInvoiceService: {
      create: routeMocks.create,
      findMany: routeMocks.findMany,
      findFirst: routeMocks.findFirst,
      updateMany: routeMocks.updateMany,
    },
  },
}));

import { PATCH } from '@/app/api/invoice-services/[id]/route';
import { GET, POST } from '@/app/api/invoice-services/route';

const user = { id: 'user-1', email: 'user-1@example.test' };
const saved = {
  id: 'service-1',
  name: 'Monthly bookkeeping',
  description: 'Bookkeeping and monthly reporting',
  rateCents: 15_000,
  createdAt: new Date('2026-10-01T12:00:00.000Z'),
  updatedAt: new Date('2026-10-01T12:00:00.000Z'),
};

function request(method: 'GET' | 'POST' | 'PATCH', body?: unknown) {
  return new Request('https://paidquick.test/api/invoice-services/service-1', {
    method,
    ...(body === undefined
      ? {}
      : {
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
  });
}

describe('saved invoice service API', () => {
  beforeEach(() => {
    routeMocks.create.mockReset();
    routeMocks.findMany.mockReset();
    routeMocks.findFirst.mockReset();
    routeMocks.requireProAccess.mockReset();
    routeMocks.updateMany.mockReset();
    routeMocks.requireProAccess.mockResolvedValue(user);
    routeMocks.findMany.mockResolvedValue([saved]);
    routeMocks.create.mockResolvedValue(saved);
    routeMocks.updateMany.mockResolvedValue({ count: 1 });
    routeMocks.findFirst.mockResolvedValue(saved);
  });

  it('validates the request before persistence and stores the authenticated owner id', async () => {
    const invalid = await POST(
      request('POST', { name: '', description: 'Valid description', rateCents: -1 }),
    );
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({
      errors: {
        name: 'Enter a service name.',
        rateCents: 'Rate cannot be negative.',
      },
    });
    expect(routeMocks.create).not.toHaveBeenCalled();

    const malformedRate = await POST(
      request('POST', {
        name: 'Monthly bookkeeping',
        description: 'Bookkeeping and monthly reporting',
        rateCents: '150.00',
      }),
    );
    expect(malformedRate.status).toBe(400);
    expect(await malformedRate.json()).toEqual({
      errors: { rateCents: 'Enter a valid non-negative rate.' },
    });
    expect(routeMocks.create).not.toHaveBeenCalled();

    const created = await POST(
      request('POST', {
        name: 'Monthly bookkeeping',
        description: 'Bookkeeping and monthly reporting',
        rateCents: 15_000,
      }),
    );
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ item: { id: saved.id, rateCents: 15_000 } });
    expect(routeMocks.create).toHaveBeenCalledWith({
      data: {
        name: 'Monthly bookkeeping',
        description: 'Bookkeeping and monthly reporting',
        rateCents: 15_000,
        userId: user.id,
      },
    });
  });

  it('loads only the authenticated owner’s services and scopes updates to that owner', async () => {
    const loaded = await GET(request('GET'));
    expect(loaded.status).toBe(200);
    expect(await loaded.json()).toMatchObject({ items: [{ id: saved.id }] });
    expect(routeMocks.findMany).toHaveBeenCalledWith({
      where: { userId: user.id },
      orderBy: [{ createdAt: 'desc' }, { name: 'asc' }],
    });

    const updated = await PATCH(
      request('PATCH', { description: 'Monthly bookkeeping and reporting' }),
      { params: Promise.resolve({ id: saved.id }) },
    );
    expect(updated.status).toBe(200);
    expect(routeMocks.updateMany).toHaveBeenCalledWith({
      where: { id: saved.id, userId: user.id },
      data: { description: 'Monthly bookkeeping and reporting' },
    });
    expect(routeMocks.findFirst).toHaveBeenCalledWith({
      where: { id: saved.id, userId: user.id },
    });
  });

  it('rejects unauthenticated access before reading or writing data', async () => {
    routeMocks.requireProAccess.mockRejectedValue(
      Response.json({ error: 'Unauthorized' }, { status: 401 }),
    );
    const [loaded, created] = await Promise.all([
      GET(request('GET')),
      POST(request('POST', { name: 'Design', description: 'Design', rateCents: 0 })),
    ]);
    expect(loaded.status).toBe(401);
    expect(created.status).toBe(401);
    expect(routeMocks.findMany).not.toHaveBeenCalled();
    expect(routeMocks.create).not.toHaveBeenCalled();
  });
});
