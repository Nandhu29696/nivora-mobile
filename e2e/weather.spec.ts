import { expect, test, type Page } from '@playwright/test';

import { fakeApi, type FakeApi } from './fake-api';

// The Weather page's climate parts: the air-quality and UV card, climate warnings, and the
// "Climate news alerts" switch, which saves to the account and survives a reload.

const PLACE = {
  id: '00000000-0000-4000-8000-0000000000aa', label: 'Home', name: 'Leeds, England, United Kingdom',
  latitude: 53.8, longitude: -1.55, timezone: 'Europe/London', is_primary: true, alerts_enabled: true,
};

function forecast() {
  const day = (i: number) => new Date(Date.UTC(2026, 6, 1 + i)).toISOString().slice(0, 10);
  return {
    place: { id: PLACE.id, label: PLACE.label, name: PLACE.name },
    timezone: 'Europe/London',
    utc_offset_seconds: 3600,
    current: {
      temperature: 31, feels_like: 34, wind_speed: 9, precipitation: 0, summary: 'Clear sky', weather_code: 0,
      rain_probability: 5, is_day: true, local_time: `${day(0)}T13:00`, sunrise: `${day(0)}T04:40`,
      sunset: `${day(0)}T21:40`, uv_max: 9,
    },
    air: { us_aqi: 164, pm2_5: 61, peak_aqi: 215, peak_time: `${day(0)}T20:00`, label: 'Unhealthy' },
    climate: [{ kind: 'heatwave', title: 'Heatwave: up to 34°C for 3 days', start: day(0), end: day(2), urgent: false }],
    warnings: [],
    hourly: [],
    daily: [0, 1, 2, 3, 4].map((i) => ({
      date: day(i), temp_min: 17, temp_max: 31 - i, precipitation_probability: 5, weather_code: 0, summary: 'Clear sky',
    })),
  };
}

/** The API for the page; the climate-watch setting lives here like on the server. */
async function weatherApi(page: Page): Promise<FakeApi> {
  const watch = { enabled: true, last_sent_on: null as string | null };
  return fakeApi(page, {
    'GET /api/v1/weather/places': () => [PLACE],
    'GET /api/v1/weather/forecast': () => forecast(),
    'GET /api/v1/weather/climate-watch': () => watch,
    'PUT /api/v1/weather/climate-watch': (body) => Object.assign(watch, body as { enabled: boolean }),
  });
}

test('shows air quality, UV and the climate warning', async ({ page }) => {
  const api = await weatherApi(page);
  await page.goto('/weather');
  await expect(page.getByText('Air 164')).toBeVisible();
  await expect(page.getByText('Unhealthy · up to 215 later')).toBeVisible();
  await expect(page.getByText('UV 9')).toBeVisible();
  await expect(page.getByText('Very high today')).toBeVisible();
  await expect(page.getByText('Heatwave: up to 34°C for 3 days')).toBeVisible();
  expect(api.unexpected).toEqual([]);
});

test('climate news alerts can be turned off, and stay off after a reload', async ({ page }) => {
  const api = await weatherApi(page);
  await page.goto('/weather');
  const alerts = page.getByRole('switch', { name: 'Climate news alerts' });
  await expect(alerts).toBeChecked();

  await alerts.click();
  await expect(alerts).not.toBeChecked();
  await expect.poll(() => api.calls.filter((c) => c.method === 'PUT').map((c) => c.body)).toEqual([{ enabled: false }]);

  await page.reload();
  await expect(page.getByText('Air 164')).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Climate news alerts' })).not.toBeChecked();

  await page.getByRole('switch', { name: 'Climate news alerts' }).click();
  await expect(page.getByRole('switch', { name: 'Climate news alerts' })).toBeChecked();
  expect(api.calls.filter((c) => c.method === 'PUT').map((c) => c.body)).toEqual([{ enabled: false }, { enabled: true }]);
  expect(api.unexpected).toEqual([]);
});

test('no air or UV card when the forecast has neither', async ({ page }) => {
  const api = await weatherApi(page);
  api.routes['GET /api/v1/weather/forecast'] = () => ({
    ...forecast(), air: null, climate: [], current: { ...forecast().current, uv_max: null, sunrise: null },
  });
  await page.goto('/weather');
  await expect(page.getByText('Climate news alerts')).toBeVisible();
  await expect(page.getByText(/^Air \d+/)).toHaveCount(0);
  await expect(page.getByText(/^UV \d+/)).toHaveCount(0);
  await expect(page.getByText('Heatwave: up to 34°C for 3 days')).toHaveCount(0);
});
