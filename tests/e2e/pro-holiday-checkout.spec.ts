import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('a logged-out Holiday annual choice reaches hosted checkout after one signup flow', async ({ page }, testInfo) => {
  await page.route('https://checkout.example.test/holiday-annual', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<main><h1>Test checkout session</h1><p>Holiday annual checkout</p></main>',
    }),
  );

  await page.goto('/upgrade');
  await page.getByRole('link', { name: 'Choose Holiday Deal - $39 for 1 year' }).click();
  await expect(page).toHaveURL(/\/signup\?plan=annual&offer=holiday-2026/);

  await page.getByLabel('Name', { exact: true }).fill('Holiday Checkout Test');
  await page.getByLabel('Email address').fill(`holiday-${randomUUID()}@example.test`);
  await page.getByLabel('Password').fill(`Test-${randomUUID()}-Pass!`);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByRole('heading', { name: 'Test checkout session' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page).toHaveURL('https://checkout.example.test/holiday-annual');
  await page.screenshot({ path: testInfo.outputPath('holiday-annual-checkout.png'), fullPage: true });
});

test('a returning customer keeps the Holiday annual choice through sign-in', async ({ page, baseURL }, testInfo) => {
  const origin = new URL(baseURL ?? 'http://localhost:3000').origin;
  const email = `holiday-returning-${randomUUID()}@example.test`;
  const password = `Test-${randomUUID()}-Pass!`;
  const signup = await page.request.post('/api/auth/sign-up/email', {
    headers: { origin },
    data: { name: 'Returning Checkout Test', email, password },
  });
  expect(signup.status()).toBe(200);
  await page.context().clearCookies();

  await page.route('https://checkout.example.test/holiday-annual', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<main><h1>Test checkout session</h1><p>Holiday annual checkout</p></main>',
    }),
  );
  await page.goto('/upgrade');
  await page.getByRole('link', { name: 'Choose Holiday Deal - $39 for 1 year' }).click();
  await expect(page).toHaveURL(/\/signup\?plan=annual&offer=holiday-2026/);
  await page.getByRole('link', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/login\?plan=annual&offer=holiday-2026&callbackURL=/);

  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Test checkout session' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page).toHaveURL('https://checkout.example.test/holiday-annual');
  await page.screenshot({
    path: testInfo.outputPath('returning-holiday-annual-checkout.png'),
    fullPage: true,
  });
});

test('public routes respond on repeated local loads', async ({ page }, testInfo) => {
  for (const route of ['/', '/login', '/signup', '/help', '/blog']) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await page.goto(route);
      expect(response?.status(), `${route} load ${attempt + 1}`).toBeLessThan(400);
    }
  }

  await page.screenshot({ path: testInfo.outputPath('public-routes-repeated-loads.png'), fullPage: true });
});

test('the annual price terms and primary links fit at 320px', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/');

  await expect(
    page.getByText(
      '$39 one-time for your first year. Renew at $90/year only if you choose. No auto-renewal.',
      { exact: true },
    ).first(),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Make a free invoice' }).first()).toBeVisible();
  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(horizontalOverflow).toBe(0);
  await page.screenshot({ path: testInfo.outputPath('holiday-pricing-320px.png'), fullPage: true });
});
