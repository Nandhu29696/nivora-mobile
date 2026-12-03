/**
 * Phone health sync (H4). This file is the web and fallback build: there's nothing to
 * read. The real readers are health-sync.android.ts (Health Connect) and
 * health-sync.ios.ts (Apple Health); Metro picks the one for the platform.
 */
export type SyncSource = 'health_connect' | 'healthkit';

export type SyncItem = {
  kind: 'water' | 'sleep' | 'exercise' | 'weight' | 'steps';
  external_id: string;
  start?: string;
  end: string;
  amount: number;
  title?: string;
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
