import { expect, test } from '@playwright/test';

import { failWith, fakeApi, slowly, sse, type FakeApi } from './fake-api';

// Everyday fixes: settings that save on the website, no double adds, errors that don't look
// like an empty page, removing a place asks first, the assistant's changes show up, and the
// narrow website fits its screen.

const PREFS = { topics: ['tech'], keywords: [], muted: [], digest_enabled: false, digest_time: '08:00' };
const TOPICS = [{ key: 'tech', label: 'Tech' }, { key: 'science', label: 'Science' }];

const newsRoutes = (prefs: typeof PREFS) => ({
  'GET /api/v1/news/topics': () => TOPICS,
  'GET /api/v1/news/feed': () => [],
  'GET /api/v1/news/preferences': () => prefs,
  'PUT /api/v1/news/preferences': (body: unknown) => Object.assign(prefs, body as object),
});
const puts = (api: FakeApi) => api.calls.filter((c) => c.method === 'PUT').map((c) => c.body);

test('news keywords save when the field is left, and only if they changed', async ({ page }) => {
  const api = await fakeApi(page, newsRoutes({ ...PREFS }));
  await page.goto('/news');
  await page.getByRole('button', { name: 'Your interests' }).click();
  const keywords = page.getByLabel('Keywords to follow');
  await keywords.fill('Leeds, electric cars');
  await keywords.blur();
  await expect.poll(() => puts(api)).toEqual([{ keywords: ['Leeds', 'electric cars'] }]);

  // Leaving it again without a change saves nothing more.
  await keywords.focus();
  await keywords.blur();
  await page.waitForTimeout(300);
  expect(puts(api)).toHaveLength(1);
});

test('two quick topic taps keep both', async ({ page }) => {
  const prefs = { ...PREFS };
  const api = await fakeApi(page, {
    ...newsRoutes(prefs),
    'PUT /api/v1/news/preferences': (body) => slowly(400, Object.assign(prefs, body as object)),
  });
  await page.goto('/news');
  await page.getByRole('button', { name: 'Your interests' }).click();
  const interests = page.getByLabel('Keywords to follow').locator('xpath=..');
  await interests.getByText('Science', { exact: true }).click();
  await interests.getByText('Tech', { exact: true }).click();
  // The second tap starts from the first one's result, so Science isn't lost.
  await expect.poll(() => puts(api)).toEqual([{ topics: ['tech', 'science'] }, { topics: ['science'] }]);
  await expect.poll(() => prefs.topics).toEqual(['science']);
});

test('pressing Enter twice while adding a task adds it once', async ({ page }) => {
  const api = await fakeApi(page, {
    'GET /api/v1/tasks': () => [],
    'POST /api/v1/tasks': (body) => slowly(800, { id: 't1', status: 'open', priority: 'normal', ...(body as object) }),
  });
  await page.goto('/tasks');
  const title = page.getByLabel('New task title');
  await title.fill('Buy milk');
  await title.press('Enter');
  await title.press('Enter');
  await expect.poll(() => api.calls.filter((c) => c.method === 'POST' && c.path === '/api/v1/tasks').length).toBe(1);
  await page.waitForTimeout(1200);
  expect(api.calls.filter((c) => c.method === 'POST' && c.path === '/api/v1/tasks')).toHaveLength(1);
});

test('places that fail to load say so, instead of offering to set up Home again', async ({ page }) => {
  const api = await fakeApi(page, {
    'GET /api/v1/weather/places': () => failWith(503, 'Weather is resting'),
    'GET /api/v1/weather/climate-watch': () => ({ enabled: true, last_sent_on: null }),
  });
  await page.goto('/weather');
  await expect(page.getByText('Couldn’t load your places')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  expect(api.calls.some((c) => c.method === 'POST' && c.path.startsWith('/api/v1/weather/places'))).toBe(false);
});

test('removing a place asks first', async ({ page }) => {
  const PLACE = {
    id: '00000000-0000-4000-8000-0000000000aa', label: 'Home', name: 'Leeds, England, United Kingdom',
    latitude: 53.8, longitude: -1.55, timezone: 'Europe/London', is_primary: true, alerts_enabled: true,
  };
  const api = await fakeApi(page, {
    'GET /api/v1/weather/places': () => [PLACE],
    'GET /api/v1/weather/forecast': () => failWith(503, 'later'),
    'GET /api/v1/weather/climate-watch': () => ({ enabled: true, last_sent_on: null }),
    [`DELETE /api/v1/weather/places/${PLACE.id}`]: () => null,
  });
  await page.goto('/weather');
  const remove = page.getByText('Remove Home');
  page.once('dialog', (d) => d.dismiss());
  await remove.click();
  await page.waitForTimeout(300);
  expect(api.calls.some((c) => c.method === 'DELETE')).toBe(false);

  page.once('dialog', (d) => d.accept());
  await remove.click();
  await expect.poll(() => api.calls.filter((c) => c.method === 'DELETE').map((c) => c.path))
    .toEqual([`/api/v1/weather/places/${PLACE.id}`]);
});

test('a task the assistant adds shows up in the open task list', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'phone', 'the top bar is on the wide website');
  const tasks: object[] = [];
  const CALL_SAM = {
    id: 't1', title: 'Call Sam', notes: null, due_at: null, priority: 'normal', status: 'open',
    source_agent: 'assistant', completed_at: null,
  };
  await fakeApi(page, {
    'GET /api/v1/tasks': () => tasks,
    'GET /api/v1/assistant/conversations': () => [],
    'POST /api/v1/assistant/chat': () => {
      tasks.push(CALL_SAM); // what the server's add_task did
      return sse([
        { type: 'start', conversation_id: 'c1' },
        { type: 'tool', id: 'call_1', name: 'add_task', status: 'running' },
        { type: 'tool', id: 'call_1', name: 'add_task', status: 'done' },
        { type: 'text', delta: 'Added it.' },
        { type: 'done', message_id: 'm', conversation_id: 'c1' },
      ]);
    },
  });
  await page.goto('/tasks');
  await expect(page.getByLabel('New task title')).toBeVisible();
  await page.getByLabel('Ask Personal AI Agent').fill('Remind me to call Sam');
  await page.getByLabel('Ask Personal AI Agent').press('Enter');
  const panel = page.getByRole('dialog', { name: 'Assistant' });
  await expect(panel.getByText('Added it.')).toBeVisible();
  await page.keyboard.press('Escape');
  // The list refreshed by itself: no reload, no moving away and back.
  await expect(page.getByText('Call Sam', { exact: true })).toBeVisible();
});

test('the public header fits a narrow phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.route('http://api.test/**', (r) => r.fulfill({ status: 401, json: { detail: 'signed out' },
    headers: { 'Access-Control-Allow-Origin': 'http://localhost:8091', 'Access-Control-Allow-Credentials': 'true' } }));
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('on a phone, a toast shows inside the screen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'phone layout');
  const prefs = { ...PREFS };
  await fakeApi(page, {
    ...newsRoutes(prefs),
    'PUT /api/v1/news/preferences': () => failWith(500, 'Couldn’t save that'),
  });
  await page.goto('/news');
  await page.getByRole('button', { name: 'Your interests' }).click();
  await page.getByLabel('Keywords to follow').fill('Leeds');
  await page.getByLabel('Keywords to follow').blur();
  const toast = page.getByText('Couldn’t save that').last();
  await expect(toast).toBeVisible();
  const box = (await toast.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
});
