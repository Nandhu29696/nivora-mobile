import { expect, test } from '@playwright/test';

import { failWith, fakeApi } from './fake-api';

// Coming back from Google: the app confirms the connection itself (signed in), so a consent
// link someone else started can't connect accounts across users.

test('back from Google, the app confirms and says it’s connected', async ({ page }) => {
  const api = await fakeApi(page, {
    'POST /api/v1/integrations/google/finish': () => ({ status: 'connected', reason: null, service: 'calendar' }),
  });
  await page.goto('/integrations?status=confirm&finish=one-time-code-123&service=calendar');
  await expect(page.getByText('Google Calendar connected.')).toBeVisible();
  const call = api.calls.find((c) => c.path === '/api/v1/integrations/google/finish');
  expect(call?.body).toEqual({ finish: 'one-time-code-123' });
});

test('a connection started from another account is refused, with the reason', async ({ page }) => {
  await fakeApi(page, {
    'POST /api/v1/integrations/google/finish': () => failWith(403, 'This Google connection was started from a different account, so it wasn’t connected.'),
  });
  await page.goto('/integrations?status=confirm&finish=someone-elses&service=gmail');
  await expect(page.getByText(/started from a different account/)).toBeVisible();
});
