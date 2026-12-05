import { expect, test } from '@playwright/test';

import { USER, failWith, fakeApi } from './fake-api';

// A new password account confirms its email with a 6-digit code. Nothing else waits for it,
// so the person can skip it, and a banner reminds them until it's done.

const UNCONFIRMED = { ...USER, email_verified: false };

test('after sign-up, the code confirms the email', async ({ page }) => {
  let signedUp = false;
  const api = await fakeApi(page, {
    'POST /api/v1/auth/refresh': () => (signedUp
      ? { access_token: 'test', refresh_token: null, expires_in: 900, user: UNCONFIRMED }
      : failWith(401, 'Sign in to continue')),
    'POST /api/v1/auth/register': () => {
      signedUp = true;
      return { access_token: 'test', refresh_token: null, expires_in: 900, user: UNCONFIRMED };
    },
    'POST /api/v1/auth/email/verify': (body) => ((body as { code: string }).code === '482913'
      ? { ...USER, email_verified: true }
      : failWith(400, "That code isn't right. 4 tries left.")),
  });
  await page.goto('/login?mode=register');
  await page.getByRole('textbox', { name: 'Your name' }).fill('Sam');
  await page.getByRole('textbox', { name: 'Email' }).fill('sam@example.test');
  await page.getByRole('textbox', { name: 'Password' }).fill('lisbon-trip-2026');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();

  await expect(page.getByText(/We sent a 6-digit code to/)).toBeVisible();
  // The sign-up already sent one, so resending waits.
  await expect(page.getByRole('button', { name: /Send again in \d+s/ })).toBeDisabled();

  const code = page.getByRole('textbox', { name: '6-digit code' });
  await code.fill('111111');
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByText("That code isn't right. 4 tries left.")).toBeVisible();

  await code.fill('482 913');
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByText('sam@example.test is confirmed.')).toBeVisible();
  const calls = api.calls.filter((c) => c.path === '/api/v1/auth/email/verify').map((c) => c.body);
  expect(calls).toEqual([{ code: '111111' }, { code: '482913' }]);
  expect(api.calls.some((c) => c.path === '/api/v1/auth/email/code')).toBe(false);
});

test('an unconfirmed account sees a reminder, and the resend wait comes from the server', async ({ page }) => {
  // Say a code went out a few seconds ago, on another device: the server says how long to wait.
  const api = await fakeApi(page, {
    'POST /api/v1/auth/refresh': () => ({ access_token: 'test', refresh_token: null, expires_in: 900, user: UNCONFIRMED }),
    'POST /api/v1/auth/email/code': () =>
      failWith(429, 'A code was sent recently. Try again shortly.', { 'Retry-After': '42' }),
  });
  await page.goto('/settings');
  await expect(page.getByText('Email alerts and emailed exports start once you enter the code we sent.')).toBeVisible();
  await page.getByRole('button', { name: 'Confirm email' }).click();

  await expect(page.getByText(/We’ll send a 6-digit code to/)).toBeVisible();
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByRole('button', { name: /Send again in 4[0-2]s/ })).toBeDisabled();
  // A wait isn't an error.
  await expect(page.getByText('A code was sent recently. Try again shortly.')).toHaveCount(0);
  expect(api.calls.filter((c) => c.path === '/api/v1/auth/email/code')).toHaveLength(1);
});

test('a code sent from the reminder starts the countdown', async ({ page }) => {
  await fakeApi(page, {
    'POST /api/v1/auth/refresh': () => ({ access_token: 'test', refresh_token: null, expires_in: 900, user: UNCONFIRMED }),
    'POST /api/v1/auth/email/code': () => ({ status: 'sent', retry_after: 60 }),
  });
  await page.goto('/verify-email');
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByText(/We sent a 6-digit code to/)).toBeVisible();
  await expect(page.getByText('New code sent. Check your inbox and spam folder.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Send again in (60|59|58)s/ })).toBeDisabled();
});

test('a confirmed account sees no reminder', async ({ page }) => {
  await fakeApi(page, {});
  await page.goto('/settings');
  await expect(page.getByText('Connections').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm email' })).toHaveCount(0);
});
