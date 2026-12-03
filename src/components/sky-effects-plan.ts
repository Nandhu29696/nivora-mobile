import type { Sky } from '@/core/sky';

/** What the moving sky shows for a given sky. Shared by the website and phone versions. */

export type SkyEffectsProps = { sky: Sky };

/** A fixed pseudo-random number in [0, 1) for item i and property k: same sky, same picture. */
export function rand(i: number, k: number): number {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export type Effects = {
  stars: number; starHeight: number; starDim: number; moon: number;
  sun: number; horizon: string | null; haze: boolean; lightning: boolean;
  clouds: { top: number; w: number; d: number; o: number; phase: number }[]; cloudColor: string;
  drops: number; dropColor: string; flakes: number;
  mist: { top: number; h: number; d: number; o: number }[];
};

const RAIN = { light: 30, normal: 60, heavy: 95 };
const SNOW = { light: 30, normal: 55, heavy: 90 };

export function effectsFor(sky: Sky, platform: 'web' | 'phone'): Effects {
  const { time, condition, amount } = sky;
  // Phones get fewer particles: they draw one copy per screen and have less to spare.
  const scale = platform === 'web' ? 1 : 0.35;
  const night = time === 'night';
  const wet = condition === 'rain' || condition === 'storm';
  const overcast = wet || condition === 'cloudy' || condition === 'snow' || condition === 'fog';

  const stars = night ? (overcast ? (condition === 'cloudy' ? 18 : 0) : 70)
    : time === 'evening' && !overcast ? 16 : 0;
  const cloudCount = { clear: 0, partly: 3, cloudy: 6, rain: 5, storm: 6, snow: 4, fog: 0, hot: 0 }[condition];
  const clouds = Array.from({ length: cloudCount }, (_, i) => ({
    top: 4 + rand(i, 20) * (condition === 'partly' ? 30 : 45),
    w: (condition === 'partly' ? 220 : 280) + rand(i, 21) * 240,
    d: 90 + rand(i, 22) * 110, // seconds to cross the page
    o: (condition === 'partly' ? 0.55 : 0.75) + rand(i, 23) * 0.25,
    phase: rand(i, 24),
  }));
  const cloudColor = condition === 'storm' ? 'rgba(160,166,196,0.75)'
    : wet ? 'rgba(196,205,222,0.8)'
      : night ? 'rgba(196,200,232,0.6)'
        : time === 'evening' || time === 'dawn' ? 'rgba(255,226,216,0.8)' : 'rgba(255,255,255,0.85)';

  return {
    stars: Math.round(stars * (platform === 'web' ? 1 : 0.45)),
    starHeight: night ? 70 : 35,
    starDim: night ? 0.3 : 0.1,
    moon: night && !wet && condition !== 'fog' ? (condition === 'cloudy' || condition === 'snow' ? 0.5 : 1) : 0,
    sun: (time === 'day' || time === 'morning') && (condition === 'clear' || condition === 'partly' || condition === 'hot')
      ? (condition === 'hot' ? 1 : time === 'morning' ? 0.75 : 0.9) : 0,
    horizon: time === 'dawn' ? 'rgba(255,196,160,0.6)' : time === 'evening' ? 'rgba(255,170,130,0.55)' : null,
    haze: condition === 'hot',
    lightning: condition === 'storm',
    clouds: platform === 'web' ? clouds : clouds.slice(0, 4),
    cloudColor,
    drops: wet ? Math.round(RAIN[amount] * scale) : 0,
    dropColor: condition === 'storm' ? 'rgba(70,84,128,0.34)' : 'rgba(80,104,150,0.3)',
    flakes: condition === 'snow' ? Math.round(SNOW[amount] * scale) : 0,
    mist: condition === 'fog' ? [
      { top: 12, h: 26, d: 26, o: 0.9 }, { top: 42, h: 30, d: 34, o: 0.8 }, { top: 70, h: 28, d: 30, o: 0.85 },
    ] : wet && amount === 'heavy' ? [{ top: 68, h: 30, d: 30, o: 0.45 }] : [],
  };
}
