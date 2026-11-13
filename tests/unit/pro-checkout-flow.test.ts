import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiFetch = vi.hoisted(() => vi.fn());

vi.mock('@/lib/api-client', () => ({ apiFetch }));

import { startProTrialOrCheckout } from '@/lib/business/pro-checkout';

describe('PaidQuick Pro checkout request flow', () => {
  beforeEach(() => {
    apiFetch.mockReset();
  });

  it('uses the first status result and opens the selected annual checkout without another status request', async () => {
    apiFetch
      .mockResolvedValueOnce({ active: true, plan: 'trial', trialEligible: false })
      .mockResolvedValueOnce({ url: 'https://checkout.example.test/yearly-prepaid' });

    await expect(startProTrialOrCheckout('annual')).resolves.toEqual({
      kind: 'checkout',
      url: 'https://checkout.example.test/yearly-prepaid',
    });
    expect(apiFetch).toHaveBeenCalledTimes(2);
    expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/pro/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan: 'annual', continueHolidayAnnual: false }),
      schema: expect.anything(),
    });
  });

  it('starts an eligible trial and sends the person to the dashboard, never to checkout', async () => {
    apiFetch
      .mockResolvedValueOnce({ active: false, trialEligible: true })
      .mockResolvedValueOnce({ status: 'trialing', active: true });

    await expect(startProTrialOrCheckout('monthly')).resolves.toEqual({ kind: 'active' });
    expect(apiFetch).toHaveBeenCalledTimes(2);
    expect(apiFetch).toHaveBeenNthCalledWith(2, '/api/pro/trial/start', {
      method: 'POST',
      schema: expect.anything(),
    });
    expect(apiFetch).not.toHaveBeenCalledWith('/api/pro/checkout', expect.anything());
  });

  it('opens checkout for an account that already used its trial', async () => {
    apiFetch
      .mockResolvedValueOnce({ active: false, trialEligible: false })
      .mockResolvedValueOnce({ url: 'https://checkout.example.test/monthly' });

    await expect(startProTrialOrCheckout('monthly')).resolves.toEqual({
      kind: 'checkout',
      url: 'https://checkout.example.test/monthly',
    });
  });

  it('reports a flagged repeat trial instead of opening checkout', async () => {
    apiFetch
      .mockResolvedValueOnce({ active: false, trialEligible: true })
      .mockResolvedValueOnce({ status: 'trialing', active: false, trialFlagged: true });

    await expect(startProTrialOrCheckout('monthly')).resolves.toEqual({ kind: 'flagged' });
  });
});
