import { expect, test } from '@playwright/test';

test('the plan page shows exactly the $5/month and $39/year cards with a no-card trial', async ({
  page,
}, testInfo) => {
  await page.goto('/upgrade');

  const cards = page.locator('article').filter({ has: page.getByRole('heading', { level: 3 }) });
  await expect(cards).toHaveCount(2);
  await expect(page.getByRole('heading', { name: '$5/month', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: '$39/year', exact: true })).toBeVisible();
  await expect(
    page.getByText('Paid once, no auto-renew. Save 35% vs monthly ($60 vs $39).'),
  ).toBeVisible();

  const trialLinks = page.getByRole('link', { name: 'Start 7-day free trial, no card needed' });
  await expect(trialLinks).toHaveCount(2);
  await expect(trialLinks.nth(0)).toHaveAttribute('href', '/signup?plan=monthly');
  await expect(trialLinks.nth(1)).toHaveAttribute('href', '/signup?plan=annual');
  await expect(page.getByText(/holiday|\$9\/month|\$90/i)).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('pro-plan-cards.png'), fullPage: true });
});

test('public routes respond on repeated local loads', async ({ page }, testInfo) => {
  for (const route of ['/', '/login', '/signup', '/help', '/blog']) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await page.goto(route);
      expect(response?.status(), `${route} load ${attempt + 1}`).toBeLessThan(400);
    }
  }

  await page.screenshot({
    path: testInfo.outputPath('public-routes-repeated-loads.png'),
    fullPage: true,
  });
});

test('the annual price terms and primary links fit at 320px', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/');

  await expect(
    page
      .getByText('Or $39/year paid once — save 35% vs monthly. No auto-renew.', { exact: true })
      .first(),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Make a free invoice' }).first()).toBeVisible();
  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(horizontalOverflow).toBe(0);
  await page.screenshot({ path: testInfo.outputPath('pro-pricing-320px.png'), fullPage: true });
});
