import { Platform } from 'react-native';

import { api } from './api';
import { usePushStatus, type PushStatus } from './push';

/**
 * Browser push (Web Push with VAPID keys). The service worker in public/sw.js shows the alert,
 * even with the site closed. Every function here never throws: it returns a status for the
 * Alerts screen instead.
 */

const SW_URL = '/sw.js';

export function webPushSupported(): boolean {
  return Platform.OS === 'web' && typeof window !== 'undefined' && 'serviceWorker' in navigator
    && 'PushManager' in window && 'Notification' in window && window.isSecureContext;
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function failed(error: unknown): PushStatus {
  return { registered: false, reason: error instanceof Error ? error.message : 'Browser notifications failed' };
}

function set(status: PushStatus): PushStatus {
  usePushStatus.setState({ status });
  return status;
}

async function subscribe(): Promise<PushStatus> {
  const { data } = await api.get<{ enabled: boolean; public_key: string }>('/api/v1/notifications/webpush/key');
  if (!data.enabled) return { registered: false, reason: 'The server has no push keys set up yet' };
  const reg = await navigator.serviceWorker.register(SW_URL);
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(data.public_key) });
  }
  const json = sub.toJSON();
  await api.post('/api/v1/notifications/webpush/subscribe', {
    endpoint: json.endpoint, keys: json.keys,
  });
  return { registered: true };
}

/** On sign-in: re-register quietly if this browser already allowed notifications. Never prompts. */
export async function resumeWebPush(): Promise<PushStatus> {
  if (!webPushSupported()) return set({ registered: false, reason: 'This browser can’t show notifications' });
  if (Notification.permission === 'denied') {
    return set({ registered: false, reason: 'Notifications are blocked for this site in your browser settings' });
  }
  if (Notification.permission !== 'granted') return set({ registered: false, reason: 'off' });
  try { return set(await subscribe()); } catch (error) { return set(failed(error)); }
}

/** The "Turn on" button: asks the browser for permission, then subscribes. */
export async function enableWebPush(): Promise<PushStatus> {
  if (!webPushSupported()) return set({ registered: false, reason: 'This browser can’t show notifications' });
  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return set({ registered: false, reason: permission === 'denied'
        ? 'Notifications are blocked for this site in your browser settings' : 'off' });
    }
    return set(await subscribe());
  } catch (error) {
    return set(failed(error));
  }
}

/** The "Turn off" button: this browser stops getting alerts; other devices keep theirs. */
export async function disableWebPush(): Promise<PushStatus> {
  try {
    const reg = await navigator.serviceWorker.getRegistration(SW_URL);
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await api.post('/api/v1/notifications/webpush/unsubscribe', { endpoint: sub.endpoint }).catch(() => {});
      await sub.unsubscribe();
    }
    return set({ registered: false, reason: 'off' });
  } catch (error) {
    return set(failed(error));
  }
}
