// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routeMocks = vi.hoisted(() => ({
  cookieGet: vi.fn(),
  upsert: vi.fn(),
  recordProductEvent: vi.fn(),
  getSessionUser: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({ get: routeMocks.cookieGet })),
}));
vi.mock('@/lib/db', () => ({
  prisma: { budgetPlan: { upsert: routeMocks.upsert } },
}));
vi.mock('@/lib/business/product-events', () => ({
  recordProductEvent: routeMocks.recordProductEvent,
}));
vi.mock('@/lib/require-auth', () => ({
  getSessionUser: routeMocks.getSessionUser,
}));

import { PUT } from '@/app/api/budget/route';

const budget = { income: [], bills: [] };
const savedBudget = {
  id: 'budget-1',
  anonymousKey: 'a'.repeat(64),
  income: [],
  bills: [],
};

function request(headers?: HeadersInit, body: unknown = budget): Request {
  return new Request('https://paidquick.test/api/budget', {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

describe('budget save telemetry', () => {
  beforeEach(() => {
    routeMocks.cookieGet.mockReset();
    routeMocks.upsert.mockReset();
    routeMocks.recordProductEvent.mockReset();
    routeMocks.getSessionUser.mockReset();

    routeMocks.cookieGet.mockReturnValue({ value: savedBudget.anonymousKey });
    routeMocks.upsert.mockResolvedValue(savedBudget);
    routeMocks.recordProductEvent.mockResolvedValue({ created: true });
    routeMocks.getSessionUser.mockResolvedValue({ id: 'user-1' });
  });

  it('persists the budget before recording an authenticated explicit save', async () => {
    const sequence: string[] = [];
    routeMocks.upsert.mockImplementation(async () => {
      sequence.push('budget');
      return savedBudget;
    });
    routeMocks.recordProductEvent.mockImplementation(async () => {
      sequence.push('event');
      return { created: true };
    });

    const response = await PUT(request({ 'x-paidquick-budget-action': 'explicit-save' }));

    expect(response.status).toBe(200);
    expect(sequence).toEqual(['budget', 'event']);
    expect(routeMocks.recordProductEvent).toHaveBeenCalledWith({ event: 'budget_saved' }, 'user-1');
  });

  it('records an account-free event for an anonymous explicit save', async () => {
    routeMocks.getSessionUser.mockResolvedValue(null);

    const response = await PUT(request({ 'x-paidquick-budget-action': 'explicit-save' }));

    expect(response.status).toBe(200);
    expect(routeMocks.recordProductEvent).toHaveBeenCalledWith(
      { event: 'budget_saved' },
      undefined,
    );
    expect(routeMocks.getSessionUser).toHaveBeenCalledOnce();
  });

  it('does not record telemetry for invalid or failed budget saves', async () => {
    const invalidResponse = await PUT(request(undefined, { income: 'not-an-array', bills: [] }));
    expect(invalidResponse.status).toBe(400);
    expect(routeMocks.upsert).not.toHaveBeenCalled();
    expect(routeMocks.recordProductEvent).not.toHaveBeenCalled();

    routeMocks.upsert.mockRejectedValueOnce(new Error('budget write failed'));
    const failedResponse = await PUT(
      request({ 'x-paidquick-budget-action': 'explicit-save' }),
    );
    expect(failedResponse.status).toBe(500);
    expect(routeMocks.recordProductEvent).not.toHaveBeenCalled();
  });

  it('keeps anonymous saves free of account creation calls', async () => {
    routeMocks.getSessionUser.mockResolvedValue(null);

    const response = await PUT(request({ 'x-paidquick-budget-action': 'explicit-save' }));

    expect(response.status).toBe(200);
    expect(routeMocks.upsert).toHaveBeenCalledOnce();
    expect(routeMocks.getSessionUser).toHaveBeenCalledOnce();
  });
});
