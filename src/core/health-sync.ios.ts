/** Apple Health reader (iOS). Needs a development build with the HealthKit capability. */
import {
  isHealthDataAvailable,
  queryCategorySamples,
  queryQuantitySamples,
  queryStatisticsForQuantity,
  queryWorkoutSamples,
  requestAuthorization,
} from '@kingstinct/react-native-healthkit';

import type { SyncAvailability, SyncItem, SyncSource } from './health-sync';
import { dayWindows, minutesBetween, sleepOk, stepsItem } from './health-sync-shared';

export type { SyncAvailability, SyncItem, SyncSource } from './health-sync';

export const SYNC_SOURCE: SyncSource | null = 'healthkit';
export const SYNC_APP_NAME = 'Apple Health';

const STEPS = 'HKQuantityTypeIdentifierStepCount';
const WATER = 'HKQuantityTypeIdentifierDietaryWater';
const WEIGHT = 'HKQuantityTypeIdentifierBodyMass';
const SLEEP = 'HKCategoryTypeIdentifierSleepAnalysis';
// Sleep analysis values that are sleep: unspecified, core, deep, REM (not in bed or awake).
const ASLEEP = new Set([1, 3, 4, 5]);
const SAME_NIGHT_GAP_MIN = 60;

let authorized = false;

export async function syncAvailability(): Promise<SyncAvailability> {
  try {
    return isHealthDataAvailable() ? 'available' : 'unavailable';
  } catch {
    return 'unavailable'; // the native module is missing (e.g. Expo Go)
  }
}

export async function requestSyncAccess(): Promise<boolean> {
  // Apple never says which kinds were refused; reading just returns nothing for them.
  authorized = await requestAuthorization({
    toRead: [STEPS, WATER, WEIGHT, SLEEP, 'HKWorkoutTypeIdentifier'],
  });
  return authorized;
}

async function safe<T>(read: () => Promise<readonly T[]>): Promise<readonly T[]> {
  try {
    return await read();
  } catch {
    return [];
  }
}

export async function readRecent(days = 7): Promise<SyncItem[]> {
  // HealthKit crashes if queried before authorization; asking again is silent once answered.
  if (!authorized && !(await requestSyncAccess())) return [];
  const windows = dayWindows(days);
  const date = { startDate: windows[0].start, endDate: new Date() };
  const items: SyncItem[] = [];

  // Steps: statistics remove the overlap between the phone and the watch.
  for (const w of windows) {
    try {
      const res = await queryStatisticsForQuantity(STEPS, ['cumulativeSum'], {
        filter: { date: { startDate: w.start, endDate: w.end } }, unit: 'count',
      });
      const item = stepsItem(w.day, w.end, res.sumQuantity?.quantity ?? 0);
      if (item) items.push(item);
    } catch {
      break;
    }
  }

  // Sleep comes as many stage samples: join those close together into nights.
  const samples = (await safe(() => queryCategorySamples(SLEEP, { limit: 0, ascending: true, filter: { date } })))
    .filter((s) => ASLEEP.has(Number(s.value)));
  let night: { id: string; start: Date; end: Date; minutes: number } | null = null;
  const flush = () => {
    if (night && sleepOk(night.minutes)) {
      items.push({ kind: 'sleep', external_id: `sleep:${night.id}`, start: night.start.toISOString(),
        end: night.end.toISOString(), amount: Math.round(night.minutes) });
    }
  };
  for (const s of samples) {
    const start = new Date(s.startDate);
    const end = new Date(s.endDate);
    if (night && minutesBetween(night.end, start) <= SAME_NIGHT_GAP_MIN) {
      night.end = end > night.end ? end : night.end;
      night.minutes += minutesBetween(start, end);
    } else {
      flush();
      night = { id: s.uuid, start, end, minutes: minutesBetween(start, end) };
    }
  }
  flush();

  for (const w of await safe(() => queryWorkoutSamples({ limit: 0, filter: { date } }))) {
    const minutes = minutesBetween(w.startDate, w.endDate);
    if (minutes >= 1) {
      items.push({ kind: 'exercise', external_id: w.uuid, start: new Date(w.startDate).toISOString(),
        end: new Date(w.endDate).toISOString(), amount: Math.round(minutes), title: 'Workout' });
    }
  }
  for (const s of await safe(() => queryQuantitySamples(WATER, { limit: 0, unit: 'mL', filter: { date } }))) {
    if (s.quantity > 0) items.push({ kind: 'water', external_id: s.uuid, end: new Date(s.endDate).toISOString(), amount: Math.round(s.quantity) });
  }
  for (const s of await safe(() => queryQuantitySamples(WEIGHT, { limit: 0, unit: 'kg', filter: { date } }))) {
    items.push({ kind: 'weight', external_id: s.uuid, end: new Date(s.endDate).toISOString(), amount: Math.round(s.quantity * 10) / 10 });
  }
  return items;
}
