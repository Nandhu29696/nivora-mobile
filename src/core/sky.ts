import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { useAuth } from './auth-store';
import { api } from './api';
import type { Forecast } from './queries';

/**
 * The page background follows the sky at your primary weather place: its colours follow the
 * time of day (dawn, fresh morning, day, evening, night) and the weather tints them (clear,
 * cloudy, rain, storm, snow, fog, heat). components/sky-effects draws what moves on top:
 * stars and moon, sun rays, clouds, rain, lightning, snow, mist and heat haze.
 * Signed out, or with no place saved, it follows this device's clock only. The palettes stay
 * light enough for dark text, night included.
 */

export type TimeOfDay = 'dawn' | 'morning' | 'day' | 'evening' | 'night';
export type Condition = 'clear' | 'partly' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'fog' | 'hot';
export type Amount = 'light' | 'normal' | 'heavy';
export type Sky = {
  time: TimeOfDay; condition: Condition; amount: Amount;
  base: string; glows: [string, string, string, string];
};

// Four glows: top left, top right, bottom right, bottom left. Base is the page colour beneath.
const TIME: Record<TimeOfDay, { base: string; glows: Sky['glows'] }> = {
  dawn: { base: '#f5eef1', glows: ['#f7cdb9', '#f3c2d8', '#cdd3f3', '#f8dcc6'] },
  morning: { base: '#eef6f5', glows: ['#bfe7dc', '#fbe7b8', '#bcd6f2', '#dff2ea'] },
  day: { base: '#eef0f8', glows: ['#b9c6f2', '#f6cfe0', '#c3d4f7', '#ece8fa'] },
  evening: { base: '#f5ebec', glows: ['#f4bf9c', '#eeaec6', '#c6bbec', '#f6d2bf'] },
  night: { base: '#dfe2f1', glows: ['#9fa9dc', '#b3a9e0', '#98abd9', '#c9cdeb'] },
};

// Weather tints the time-of-day palette: these replace some of its glows.
const CONDITION: Partial<Record<Condition, { base?: string; glows: Partial<Record<0 | 1 | 2 | 3, string>> }>> = {
  clear: { glows: { 1: '#fbe0b0' } }, // a warm sun glow, top right (by day only; see below)
  cloudy: { base: '#eceef3', glows: { 0: '#c9cfdf', 2: '#cdd3e2' } },
  rain: { base: '#e8ecf2', glows: { 0: '#b2c0da', 2: '#aabcd8', 3: '#d2dae7' } },
  storm: { base: '#e4e4ee', glows: { 0: '#a9acd0', 1: '#bcafd6', 2: '#a2acce' } },
  snow: { base: '#f1f4f9', glows: { 0: '#dce6f6', 2: '#d3e0f4', 3: '#edf1fa' } },
  fog: { base: '#eeeff2', glows: { 0: '#d6d8df', 1: '#dfdde4', 2: '#d2d6de' } },
  hot: { base: '#f7eee5', glows: { 0: '#f7d29c', 1: '#f6bd98' } },
};

const FOG = new Set([45, 48]);
const SNOW: Record<number, Amount> = { 71: 'light', 77: 'light', 85: 'light', 73: 'normal', 75: 'heavy', 86: 'heavy' };
const RAIN: Record<number, Amount> = {
  51: 'light', 53: 'light', 55: 'light', 56: 'light', 57: 'light', 61: 'light', 80: 'light',
  63: 'normal', 81: 'normal', 65: 'heavy', 66: 'normal', 67: 'heavy', 82: 'heavy',
};
const STORM = new Set([95, 96, 99]);

export function conditionOf(code: number, temperature?: number): { condition: Condition; amount: Amount } {
  if (STORM.has(code)) return { condition: 'storm', amount: 'heavy' };
  if (SNOW[code]) return { condition: 'snow', amount: SNOW[code] };
  if (RAIN[code]) return { condition: 'rain', amount: RAIN[code] };
  if (FOG.has(code)) return { condition: 'fog', amount: 'normal' };
  if (temperature != null && temperature >= 32) return { condition: 'hot', amount: temperature >= 38 ? 'heavy' : 'normal' };
  if (code === 3) return { condition: 'cloudy', amount: 'normal' };
  return { condition: code >= 1 ? 'partly' : 'clear', amount: 'normal' };
}

/** Minutes past midnight of a local ISO time like 2026-12-03T16:05. */
const minutes = (iso: string) => Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));

export function timeOf(now: number, sunrise = 6 * 60 + 30, sunset = 18 * 60): TimeOfDay {
  if (now >= sunrise - 45 && now < sunrise + 50) return 'dawn';
  if (now >= sunset - 90 && now < sunset + 40) return 'evening';
  if (now >= sunrise + 50 && now < Math.min(11 * 60, sunset - 90)) return 'morning';
  return now >= sunrise && now < sunset ? 'day' : 'night';
}

export function skyFor(time: TimeOfDay, condition: Condition, amount: Amount = 'normal'): Sky {
  const t = TIME[time];
  const tint = condition === 'partly' ? undefined
    // A warm sun glow only by day; a clear night or evening keeps its own colours.
    : condition === 'clear' && time !== 'day' ? undefined : CONDITION[condition];
  const glows = [...t.glows] as Sky['glows'];
  for (const [i, color] of Object.entries(tint?.glows ?? {})) glows[Number(i)] = color as string;
  // At night, weather tints are mixed toward the night palette so the page stays calm.
  if (time === 'night' && tint) return { time, condition, amount, base: t.base, glows: [glows[0], t.glows[1], glows[2], t.glows[3]] };
  return { time, condition, amount, base: tint?.base ?? t.base, glows };
}

const TIMES: TimeOfDay[] = ['dawn', 'morning', 'day', 'evening', 'night'];
const CONDITIONS: Condition[] = ['clear', 'partly', 'cloudy', 'rain', 'storm', 'snow', 'fog', 'hot'];

/** Development only, website: ?sky=night-rain (or evening, storm-heavy…) to try a sky. */
function devOverride(): Sky | null {
  if (!__DEV__ || Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const want = new URLSearchParams(window.location.search).get('sky');
  if (!want) return null;
  const parts = want.split('-');
  const time = TIMES.find((t) => parts.includes(t)) ?? 'day';
  const condition = CONDITIONS.find((c) => parts.includes(c)) ?? 'clear';
  const amount = (['light', 'heavy'] as Amount[]).find((a) => parts.includes(a)) ?? 'normal';
  return skyFor(time, condition, amount);
}

export function useSky(): Sky {
  const signedIn = useAuth((s) => s.status === 'signedIn');
  const { data } = useQuery({
    queryKey: ['forecast', 'primary'],
    queryFn: () => api.get<Forecast>('/api/v1/weather/forecast').then((r) => r.data),
    enabled: signedIn,
    retry: false, // no place saved yet is a 404: the clock is enough then
    staleTime: 5 * 60_000,
  });
  // Re-check every five minutes, so evening turns into night on an open page.
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 5 * 60_000);
    return () => clearInterval(id);
  }, []);

  const forced = devOverride();
  if (forced) return forced;
  if (signedIn && data) {
    const c = data.current;
    // The place's own clock, now (the forecast itself may be a few minutes old).
    const placeNow = new Date(clock.getTime() + (data.utc_offset_seconds ?? 0) * 1000);
    const local = data.utc_offset_seconds != null ? placeNow.getUTCHours() * 60 + placeNow.getUTCMinutes()
      : c.local_time ? minutes(c.local_time) : clock.getHours() * 60 + clock.getMinutes();
    const time = c.sunrise && c.sunset ? timeOf(local, minutes(c.sunrise), minutes(c.sunset))
      : c.is_day === false ? 'night' : timeOf(local);
    const { condition, amount } = conditionOf(c.weather_code, c.temperature);
    return skyFor(time, condition, amount);
  }
  return skyFor(timeOf(clock.getHours() * 60 + clock.getMinutes()), 'clear');
}
