/**
 * Phone health sync (H4). This file is the web and fallback build: there's nothing to
 * read. The real readers are health-sync.android.ts (Health Connect) and
 * health-sync.ios.ts (Apple Health); Metro picks the one for the platform.
 */
export type SyncSource = 'health_connect' | 'healthkit';

export type SyncItem = {
  kind: 'water' | 'sleep' | 'exercise' | 'weight' | 'steps' | 'heart_rate' | 'oxygen';
  external_id: string;
  start?: string;
  end: string;
  /** heart_rate: the day's average bpm; oxygen: the day's average SpO2 %. */
  amount: number;
  title?: string;
  /** heart_rate only: the day's lowest, highest and resting bpm. */
  min?: number;
  max?: number;
  resting?: number;
  /** The watch or app that recorded it, e.g. "Galaxy Watch" or "Fitbit". */
  origin?: string;
};

export type SyncAvailability = 'available' | 'needs_update' | 'unavailable';

export const SYNC_SOURCE: SyncSource | null = null;
export const SYNC_APP_NAME = '';

export async function syncAvailability(): Promise<SyncAvailability> {
  return 'unavailable';
}

/** Ask for read access. Resolves to true when at least one kind was allowed. */
export async function requestSyncAccess(): Promise<boolean> {
  return false;
}

/** Read the last `days` days, ready to send to POST /api/v1/health/sync. */
export async function readRecent(_days = 7): Promise<SyncItem[]> {
  return [];
}
