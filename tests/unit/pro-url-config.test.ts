import { describe, expect, it } from 'vitest';
import { userNextConfig } from '../../next.user-config';

describe('PaidQuick canonical URL redirects', () => {
  it('routes legacy checkout lander sessions to the canonical success page', async () => {
    const redirects = await userNextConfig.redirects?.();
    const sessionRedirects = redirects?.filter(
      (redirect) =>
        redirect.source === '/lander' &&
        redirect.destination === 'https://www.paidquickapp.com/pro/success',
    );

    expect(sessionRedirects).toHaveLength(2);
    expect(
      sessionRedirects?.every((redirect) =>
        redirect.has?.some(
          (condition) => condition.type === 'query' && condition.key === 'session_id',
        ),
      ),
    ).toBe(true);
  });

  it('keeps invalid reset redirects ahead of generic lander redirects', async () => {
    const redirects = await userNextConfig.redirects?.();
    const landerRedirects = redirects?.filter((redirect) => redirect.source === '/lander');
    const invalidResetIndex = landerRedirects?.findIndex(
      (redirect) => redirect.destination === 'https://www.paidquickapp.com/reset-password',
    );
    const genericIndex = landerRedirects?.findIndex(
      (redirect) => redirect.destination === 'https://www.paidquickapp.com/',
    );

    expect(invalidResetIndex).toBeGreaterThanOrEqual(0);
    expect(genericIndex).toBeGreaterThan(invalidResetIndex ?? -1);
    const bareRedirectIndex = redirects?.findIndex(
      (redirect) =>
        redirect.source === '/:path*' &&
        redirect.destination === 'https://www.paidquickapp.com/:path*' &&
        redirect.has?.some(
          (condition) => condition.type === 'host' && condition.value === 'paidquickapp.com',
        ) &&
        // The http-to-https upgrade rules come first on purpose: they keep the path and query,
        // so the /lander rules still run on the https request. This finds the catch-all.
        !redirect.has?.some((condition) => condition.type === 'header'),
    );
    const lastLanderIndex = redirects?.reduce(
      (lastIndex, redirect, index) => (redirect.source === '/lander' ? index : lastIndex),
      -1,
    );

    expect(bareRedirectIndex).toBeGreaterThan(lastLanderIndex ?? -1);
  });

  it('permanently preserves every bare-domain path and incoming query', async () => {
    const redirects = await userNextConfig.redirects?.();
    const bareRedirect = redirects?.find(
      (redirect) =>
        redirect.source === '/:path*' &&
        redirect.destination === 'https://www.paidquickapp.com/:path*' &&
        redirect.has?.some(
          (condition) => condition.type === 'host' && condition.value === 'paidquickapp.com',
        ),
    );

    expect(bareRedirect).toMatchObject({
      source: '/:path*',
      destination: 'https://www.paidquickapp.com/:path*',
      statusCode: 301,
    });
    expect(bareRedirect?.destination).not.toContain('?');
  });
});
