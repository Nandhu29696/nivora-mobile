import type { IconName } from './theme';

/** WMO weather code to an Ionicons name. At night a clear or partly cloudy sky shows the moon. */
export function weatherIcon(code: number, night = false): IconName {
  if (code === 0 || code === 1) return night ? 'moon-outline' : 'sunny-outline';
  if (code === 2) return night ? 'cloudy-night-outline' : 'partly-sunny-outline';
  if (code === 3 || code === 45 || code === 48) return 'cloudy-outline';
  if (code >= 95) return 'thunderstorm-outline';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow-outline';
  return 'rainy-outline';
}

/** Whether a local ISO time (e.g. 2026-12-03T22:00) falls outside sunrise–sunset (same day's times). */
export function isNight(time: string, sunrise?: string | null, sunset?: string | null): boolean {
  if (!sunrise || !sunset) return false;
  const hm = time.slice(11, 16);
  return hm < sunrise.slice(11, 16) || hm >= sunset.slice(11, 16);
}
