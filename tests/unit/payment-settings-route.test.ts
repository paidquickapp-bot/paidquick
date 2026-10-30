// @polsia:user-owned — Pro payment destination access and persistence coverage.

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  requireProAccess: vi.fn(),
  upsert: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/business/pro-access', () => ({ requireProAccess: routeMocks.requireProAccess }));
vi.mock('@/lib/db', () => ({
  prisma: {
    invoicePaymentSettings: {
      findUnique: routeMocks.findUnique,
      upsert: routeMocks.upsert,
    },
  },
}));

import { GET, PUT } from '@/app/api/payment-settings/route';

const user = { id: 'user-1', email: 'ada@example.test' };
const emptySettings = {
  stripePaymentLink: null,
  zelle: null,
  venmo: null,
  paypal: null,
  cashApp: null,
  squarePaymentLink: null,
  bankTransfer: null,
  check: null,
};

function request(method: 'GET' | 'PUT', body?: unknown) {
  return new Request('https://paidquick.test/api/payment-settings', {
    method,
    ...(body === undefined
      ? {}
      : {
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
  });
}

describe('Pro payment destination settings route', () => {
  beforeEach(() => {
    routeMocks.findUnique.mockReset();
    routeMocks.requireProAccess.mockReset();
    routeMocks.upsert.mockReset();
    routeMocks.requireProAccess.mockResolvedValue(user);
    routeMocks.findUnique.mockResolvedValue(emptySettings);
    routeMocks.upsert.mockImplementation(async ({ create }: { create: typeof emptySettings }) => ({
      ...create,
    }));
  });

  it('returns and persists PayPal alongside Cash App for the authenticated Pro user', async () => {
    routeMocks.findUnique.mockResolvedValue({
      ...emptySettings,
      paypal: 'https://paypal.me/ada',
      cashApp: '$ada',
    });
    const loaded = await GET(request('GET'));
    expect(loaded.status).toBe(200);
    expect(await loaded.json()).toMatchObject({ paypal: 'https://paypal.me/ada', cashApp: '$ada' });
    expect(routeMocks.findUnique).toHaveBeenCalledWith({ where: { userId: user.id } });

    const saved = await PUT(
      request('PUT', {
        ...emptySettings,
        paypal: 'https://paypal.me/ada',
        cashApp: 'https://cash.app/$ada?amount=25',
      }),
    );
    expect(saved.status).toBe(200);
    expect(await saved.json()).toMatchObject({
      paypal: 'https://paypal.me/ada',
      cashApp: 'https://cash.app/$ada?amount=25',
    });
    expect(routeMocks.upsert).toHaveBeenCalledWith({
      where: { userId: user.id },
      create: {
        ...emptySettings,
        userId: user.id,
        paypal: 'https://paypal.me/ada',
        cashApp: 'https://cash.app/$ada?amount=25',
      },
      update: {
        ...emptySettings,
        paypal: 'https://paypal.me/ada',
        cashApp: 'https://cash.app/$ada?amount=25',
      },
    });
  });

  it('clears PayPal without losing Cash App and rejects unsupported or overlong values before persistence', async () => {
    const cleared = await PUT(
      request('PUT', { ...emptySettings, paypal: '   ', cashApp: '$ada' }),
    );
    expect(cleared.status).toBe(200);
    expect(routeMocks.upsert).toHaveBeenCalledTimes(1);
    expect(routeMocks.upsert.mock.calls[0]?.[0]).toMatchObject({
      update: { ...emptySettings, paypal: null, cashApp: '$ada' },
    });

    const invalid = await PUT(request('PUT', { ...emptySettings, cashApp: 'ada-on-cash-app' }));
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({
      errors: {
        cashApp:
          'Enter a Cash App cashtag (for example, $yourname) or an HTTPS cash.app link.',
      },
    });
    expect(routeMocks.upsert).toHaveBeenCalledTimes(1);

    const tooLong = await PUT(request('PUT', { ...emptySettings, cashApp: '$' + 'a'.repeat(500) }));
    expect(tooLong.status).toBe(400);
    expect(routeMocks.upsert).toHaveBeenCalledTimes(1);
  });

  it('denies both reads and writes when Pro access is not active', async () => {
    const denied = Response.json({ error: 'Active Pro access is required.' }, { status: 403 });
    routeMocks.requireProAccess.mockRejectedValue(denied);

    const [read, write] = await Promise.all([
      GET(request('GET')),
      PUT(request('PUT', { ...emptySettings, cashApp: '$ada' })),
    ]);

    expect(read.status).toBe(403);
    expect(write.status).toBe(403);
    expect(routeMocks.findUnique).not.toHaveBeenCalled();
    expect(routeMocks.upsert).not.toHaveBeenCalled();
  });
});
