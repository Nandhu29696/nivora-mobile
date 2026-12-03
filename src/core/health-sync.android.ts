/** Health Connect reader (Android). Needs a development build; not in Expo Go. */
import {
  aggregateRecord,
  getSdkStatus,
  initialize,
  readRecords,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';

import type { SyncAvailability, SyncItem, SyncSource } from './health-sync';
import { dayWindows, minutesBetween, sleepOk, stepsItem } from './health-sync-shared';

export type { SyncAvailability, SyncItem, SyncSource } from './health-sync';

export const SYNC_SOURCE: SyncSource | null = 'health_connect';
export const SYNC_APP_NAME = 'Health Connect';

const KINDS = ['Steps', 'SleepSession', 'ExerciseSession', 'Hydration', 'Weight'] as const;
// Health Connect sleep stages that aren't sleep: awake, out of bed, awake in bed.
const NOT_ASLEEP = new Set([1, 3, 7]);

export async function syncAvailability(): Promise<SyncAvailability> {
  try {
    const status = await getSdkStatus();
    if (status === SdkAvailabilityStatus.SDK_AVAILABLE) return 'available';
    if (status === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return 'needs_update';
  } catch {
    // The native module is missing (e.g. Expo Go).
  }
  return 'unavailable';
}

export async function requestSyncAccess(): Promise<boolean> {
  if (!(await initialize())) return false;
  const granted = await requestPermission(KINDS.map((recordType) => ({ accessType: 'read' as const, recordType })));
  return granted.length > 0;
}

async function safe<T>(read: () => Promise<T[]>): Promise<T[]> {
  try {
    return await read();
  } catch {
    return []; // this kind wasn't allowed
  }
}

export async function readRecent(days = 7): Promise<SyncItem[]> {
  if (!(await initialize())) return [];
  const windows = dayWindows(days);
  const timeRangeFilter = {
    operator: 'between' as const,
    startTime: windows[0].start.toISOString(),
    endTime: new Date().toISOString(),
  };
  const items: SyncItem[] = [];

  // Steps: Health Connect's aggregate removes duplicates between apps and the watch.
  for (const w of windows) {
    try {
      const res = await aggregateRecord({
        recordType: 'Steps',
        timeRangeFilter: { operator: 'between', startTime: w.start.toISOString(), endTime: w.end.toISOString() },
      });
      const item = stepsItem(w.day, w.end, res.COUNT_TOTAL ?? 0);
      if (item) items.push(item);
    } catch {
      break;
    }
  }

  for (const r of await safe(async () => (await readRecords('SleepSession', { timeRangeFilter })).records)) {
    const minutes = r.stages?.length
      ? r.stages.filter((s) => !NOT_ASLEEP.has(s.stage)).reduce((a, s) => a + minutesBetween(s.startTime, s.endTime), 0)
      : minutesBetween(r.startTime, r.endTime);
    if (r.metadata?.id && sleepOk(minutes)) {
      items.push({ kind: 'sleep', external_id: r.metadata.id, start: r.startTime, end: r.endTime, amount: Math.round(minutes) });
    }
  }
  for (const r of await safe(async () => (await readRecords('ExerciseSession', { timeRangeFilter })).records)) {
    const minutes = minutesBetween(r.startTime, r.endTime);
    if (r.metadata?.id && minutes >= 1) {
      items.push({ kind: 'exercise', external_id: r.metadata.id, start: r.startTime, end: r.endTime,
        amount: Math.round(minutes), title: r.title?.slice(0, 80) || 'Workout' });
    }
  }
  for (const r of await safe(async () => (await readRecords('Hydration', { timeRangeFilter })).records)) {
    if (r.metadata?.id && r.volume.inMilliliters > 0) {
      items.push({ kind: 'water', external_id: r.metadata.id, end: r.endTime, amount: Math.round(r.volume.inMilliliters) });
    }
  }
  for (const r of await safe(async () => (await readRecords('Weight', { timeRangeFilter })).records)) {
    if (r.metadata?.id) {
      items.push({ kind: 'weight', external_id: r.metadata.id, end: r.time, amount: Math.round(r.weight.inKilograms * 10) / 10 });
    }
  }
  return items;
}
