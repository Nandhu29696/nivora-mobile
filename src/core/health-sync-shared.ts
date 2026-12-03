/** Helpers shared by the Health Connect and Apple Health readers. */
import type { SyncItem } from './health-sync';

export function localDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Local midnight-to-midnight windows for the last `days` days, newest last. */
export function dayWindows(days: number, now = new Date()): { day: string; start: Date; end: Date }[] {
  const out = [];
  for (let back = days - 1; back >= 0; back--) {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - back);
    const next = new Date(start);
    next.setDate(next.getDate() + 1);
    out.push({ day: localDay(start), start, end: next < now ? next : now });
  }
  return out;
}

export const minutesBetween = (a: Date | string, b: Date | string) =>
  (new Date(b).getTime() - new Date(a).getTime()) / 60000;

/** Steps per day: one item per day, so a later sync replaces the day's total. */
export function stepsItem(day: string, end: Date, count: number): SyncItem | null {
  return count > 0 ? { kind: 'steps', external_id: `steps:${day}`, end: end.toISOString(), amount: Math.round(count) } : null;
}

export function sleepOk(minutes: number) {
  return minutes >= 30 && minutes <= 18 * 60;
}

/** Health Connect names the app that wrote a record by its package; show people a name instead. */
const ANDROID_APPS: Record<string, string> = {
  'com.sec.android.app.shealth': 'Samsung Health (Galaxy Watch)',
  'com.samsung.android.wear.shealth': 'Galaxy Watch',
  'com.google.android.apps.fitness': 'Google Fit',
  'com.google.android.apps.healthdata': 'Health Connect',
  'com.fitbit.FitbitMobile': 'Fitbit / Pixel Watch',
  'com.google.android.apps.wearables.maestro.companion': 'Pixel Watch',
  'com.garmin.android.apps.connectmobile': 'Garmin',
  'com.huami.watch.hmwatchmanager': 'Zepp (Amazfit)',
  'com.xiaomi.wearable': 'Mi Fitness (Xiaomi)',
  'com.mi.health': 'Mi Fitness (Xiaomi)',
  'com.xiaomi.hm.health': 'Zepp Life (Mi Band)',
  'com.huawei.health': 'Huawei Health',
  'com.ouraring.oura': 'Oura Ring',
  'com.whoop.android': 'WHOOP',
  'fi.polar.polarflow': 'Polar',
  'com.withings.wiscale2': 'Withings',
  'com.coros.coros': 'COROS',
  'com.suunto.android': 'Suunto',
  'com.strava': 'Strava',
  'com.noisefit': 'NoiseFit',
  'com.boat.crest': 'boAt Crest',
  'com.fireboltt.fire': 'Fire-Boltt',
};

export function originName(pkg?: string | null): string | undefined {
  if (!pkg) return undefined;
  return ANDROID_APPS[pkg] ?? pkg.split('.').slice(-2).join(' ');
}

/** Apple names a device after its owner ("Sam’s Apple Watch"); keep only the kind of device. */
export function appleSourceName(name?: string | null): string | undefined {
  if (!name) return undefined;
  if (/watch/i.test(name)) return 'Apple Watch';
  if (/iphone/i.test(name)) return 'iPhone';
  return name.replace(/^.*[’']s\s+/, '').slice(0, 80);
}

/** One reading per day: the average, ignoring days with nothing measured. */
export function dailyAverage(values: { at: string; value: number; origin?: string }[]): Map<string, { avg: number; end: string; origin?: string }> {
  const days = new Map<string, { sum: number; n: number; end: string; origin?: string }>();
  for (const v of values) {
    const day = localDay(new Date(v.at));
    const cur = days.get(day) ?? { sum: 0, n: 0, end: v.at, origin: v.origin };
    cur.sum += v.value;
    cur.n += 1;
    if (v.at > cur.end) cur.end = v.at;
    days.set(day, cur);
  }
  return new Map([...days].map(([d, c]) => [d, { avg: c.sum / c.n, end: c.end, origin: c.origin }]));
}
