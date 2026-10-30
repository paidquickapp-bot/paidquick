import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiFetch = vi.hoisted(() => vi.fn());

vi.mock('@/lib/api-client', () => ({ apiFetch }));

import { startProTrialOrCheckout } from '@/lib/business/pro-checkout';

describe('PaidQuick Holiday checkout request flow', () => {
  beforeEach(() => {
    apiFetch.mockReset();
  });

  it('uses the first status result and opens the selected annual checkout without another status request', async () => {
    apiFetch
      .mockResolvedValueOnce({ active: true, plan: 'trial', trialEligible: false })
      .mockResolvedValueOnce({ url: 'https://checkout.example.test/holiday-annual' });

    await expect(startProTrialOrCheckout('annual', true)).resolves.toEqual({
      kind: 'checkout',
      url: 'https://checkout.example.test/holiday-annual',
    });
    expect(apiFetch).toHaveBeenCalledTimes(2);
    expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/pro/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan: 'annual', holidayDeal: true, continueHolidayAnnual: false }),
      schema: expect.anything(),
    });
  });

  it('starts an eligible trial, refreshes its status, and opens the requested checkout in one action', async () => {
    apiFetch
      .mockResolvedValueOnce({ active: false, trialEligible: true })
      .mockResolvedValueOnce({ status: 'trialing', active: true })
      .mockResolvedValueOnce({ active: true, plan: 'trial', trialEligible: false })
      .mockResolvedValueOnce({ url: 'https://checkout.example.test/holiday-annual' });

    await expect(startProTrialOrCheckout('annual', true)).resolves.toEqual({
      kind: 'checkout',
      url: 'https://checkout.example.test/holiday-annual',
    });
    expect(apiFetch).toHaveBeenCalledTimes(4);
    expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/pro/trial/start', {
      method: 'POST',
      schema: expect.anything(),
    });
    expect(apiFetch).toHaveBeenNthCalledWith(4, '/api/pro/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan: 'annual', holidayDeal: true, continueHolidayAnnual: false }),
      schema: expect.anything(),
    });
  });
});
