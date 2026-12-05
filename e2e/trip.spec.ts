import { expect, test, type Page } from '@playwright/test';

import { fakeApi, slowly } from './fake-api';

// Planning a trip and reading it back: search as you type, a real date picker, a summary that
// follows the choices, a plan labelled by part of day, bookings, and deleting on the website.

const LISBON = { name: 'Lisbon, Lisbon, Portugal', latitude: 38.72, longitude: -9.14, timezone: 'Europe/Lisbon', country_code: 'PT' };
const INTERESTS = [{ key: 'food', label: 'Food' }, { key: 'history', label: 'History' }];

const TRIP = {
  id: 'trip-1', city: 'Lisbon', destination: 'Lisbon, Lisbon, Portugal', start_date: '2027-03-12', end_date: '2027-03-16',
  nights: 4, travellers: 2, days_until: 97, state: 'upcoming', flights_booked: true, stay_booked: false,
  country_code: 'PT', latitude: 38.72, longitude: -9.14, timezone: 'Europe/Lisbon', budget_style: 'mid',
  interests: ['food'], notes: '', itinerary_generated_by: 'llm', home: 'Leeds', packing_status: null,
  itinerary: [
    { date: '2027-03-12', title: 'Arrive and Alfama', morning: 'Fly in', afternoon: 'Walk the Alfama', evening: 'Fado dinner' },
    // No morning: the afternoon must still be called the afternoon.
    { date: '2027-03-13', title: 'Belém', morning: '', afternoon: 'Pastéis in Belém', evening: 'Sunset at the river' },
  ],
  budget: {
    currency: 'GBP', symbol: '£', total_low: 900, total_high: 1300, notes: [],
    lines: [{ category: 'stay', label: 'Stay', low: 400, high: 600, basis: '4 nights, mid-range' }],
  },
  links: [
    { kind: 'stay', name: 'Booking.com', url: 'https://www.booking.com/searchresults.html?ss=Lisbon' },
    { kind: 'transport', name: 'Skyscanner', url: 'https://www.skyscanner.net/' },
  ],
};
const FORECAST = { status: 'too_far', available_from: '2027-02-24', days: [] };

const tripRoutes = {
  'GET /api/v1/travel/interests': () => INTERESTS,
  'GET /api/v1/travel/trips/trip-1': () => TRIP,
  'GET /api/v1/travel/trips/trip-1/forecast': () => FORECAST,
};

async function noShareSheet(page: Page) {
  // Desktop Edge has a share sheet that would block the test; record copies instead.
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'share', { value: undefined, configurable: true });
    const copied: string[] = [];
    (window as unknown as { copied: string[] }).copied = copied;
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (t: string) => { copied.push(t); } }, configurable: true,
    });
  });
}

test('plan a trip: search as you type, pick dates, and see it planned', async ({ page }) => {
  const api = await fakeApi(page, {
    ...tripRoutes,
    'GET /api/v1/weather/search': () => [LISBON],
    'POST /api/v1/travel/trips': () => slowly(1500, TRIP),
  });
  await page.goto('/trip/new');
  await page.getByRole('textbox', { name: 'Destination' }).fill('Lisbon');
  await page.getByRole('button', { name: 'Choose Lisbon, Lisbon, Portugal' }).click();
  // Typing once, then pausing, is one search, not one per letter.
  expect(api.calls.filter((c) => c.path.startsWith('/api/v1/weather/search'))).toHaveLength(1);

  await page.getByLabel('Start date').fill('2027-03-12');
  await page.getByRole('button', { name: 'More nights' }).click();
  await page.getByRole('radio', { name: 'Comfort' }).click();
  await page.getByRole('button', { name: 'Food' }).click();
  await expect(page.getByText('Fri 12 – Tue 16 Mar · 4 nights').first()).toBeVisible();

  await page.getByRole('button', { name: 'Plan this trip' }).click();
  await expect(page.getByText('Checking the forecast')).toBeVisible();
  await expect(page).toHaveURL(/\/trip\/trip-1$/);
  const [post] = api.calls.filter((c) => c.method === 'POST' && c.path === '/api/v1/travel/trips');
  expect(post.body).toMatchObject({
    destination: 'Lisbon, Lisbon, Portugal', start_date: '2027-03-12', end_date: '2027-03-16',
    travellers: 2, budget_style: 'comfort', interests: ['food'],
  });
});

test('a day with no morning labels its afternoon correctly', async ({ page }) => {
  await fakeApi(page, tripRoutes);
  await page.goto('/trip/trip-1');
  await expect(page.getByText('Day 2 · Sat 13 Mar')).toBeVisible();
  const afternoon = page.getByText('Pastéis in Belém');
  await expect(afternoon).toBeVisible();
  // The label just above it is "Afternoon", and the day has no "Morning" at all.
  await expect(afternoon.locator('xpath=preceding-sibling::*[1]')).toHaveText('Afternoon');
  await expect(page.getByText('Morning')).toHaveCount(1); // day 1 only
});

test('bookings show progress, with the provider links beside what isn’t booked', async ({ page }) => {
  const api = await fakeApi(page, {
    ...tripRoutes,
    'PATCH /api/v1/travel/trips/trip-1': (body) => ({ ...TRIP, ...(body as object) }),
  });
  await page.goto('/trip/trip-1');
  await expect(page.getByText('1 of 2 booked')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Search Booking.com' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Search Skyscanner' })).toHaveCount(0); // transport is booked

  await page.getByRole('switch', { name: 'Stay booked' }).click();
  await expect(page.getByText('All booked')).toBeVisible();
  await expect.poll(() => api.calls.filter((c) => c.method === 'PATCH' && c.path === '/api/v1/travel/trips/trip-1').map((c) => c.body)).toEqual([{ stay_booked: true }]);
});

test('on the website, deleting asks first and then deletes', async ({ page }) => {
  const api = await fakeApi(page, { ...tripRoutes, 'DELETE /api/v1/travel/trips/trip-1': () => null });
  await page.goto('/trip/trip-1');
  await expect(page.getByText('Arrive and Alfama')).toBeVisible();

  page.once('dialog', (d) => d.dismiss());
  await page.getByRole('button', { name: 'Delete trip' }).click();
  expect(api.calls.some((c) => c.method === 'DELETE')).toBe(false);

  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Delete trip' }).click();
  await expect(page).toHaveURL(/\/travel$/);
  expect(api.calls.filter((c) => c.method === 'DELETE').map((c) => c.path)).toEqual(['/api/v1/travel/trips/trip-1']);
});

test('planning again asks first, because it replaces the plan', async ({ page }) => {
  const api = await fakeApi(page, tripRoutes);
  await page.goto('/trip/trip-1');
  page.once('dialog', (d) => d.dismiss());
  await page.getByRole('button', { name: 'Plan again' }).click();
  await expect(page.getByText('Arrive and Alfama')).toBeVisible();
  expect(api.calls.some((c) => c.path.endsWith('/itinerary'))).toBe(false);
});

test('without a share sheet, sharing copies the plan', async ({ page }) => {
  await noShareSheet(page);
  await fakeApi(page, tripRoutes);
  await page.goto('/trip/trip-1');
  await page.getByRole('button', { name: 'Share trip plan' }).click();
  await expect(page.getByText('Trip plan copied')).toBeVisible();
  const [copied] = await page.evaluate(() => (window as unknown as { copied: string[] }).copied);
  expect(copied).toContain('Day 2 · Sat 13 Mar: Belém');
  expect(copied).toContain('  - Afternoon: Pastéis in Belém');
  expect(copied).not.toContain('booking.com');
});
