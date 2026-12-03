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
