import type { IconName } from './theme';

/** WMO weather code to an Ionicons name. */
export function weatherIcon(code: number): IconName {
  if (code === 0 || code === 1) return 'sunny-outline';
  if (code === 2) return 'partly-sunny-outline';
  if (code === 3 || code === 45 || code === 48) return 'cloudy-outline';
  if (code >= 95) return 'thunderstorm-outline';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow-outline';
  return 'rainy-outline';
}
