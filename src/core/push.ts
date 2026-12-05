import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { api } from './api';

// Show alerts even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export type PushStatus = { registered: boolean; reason?: string };

/** The token this phone registered for the signed-in person, to take back at sign-out. */
let registeredToken: string | null = null;

/** Last registration result, shown on the Alerts screen. */
export const usePushStatus = create<{ status: PushStatus | null }>(() => ({ status: null }));

/**
 * Registers this phone for push. Needs a real device, permission, an EAS project ID and a
 * development build (Expo Go on Android has no remote push). Never throws.
 */
export async function registerForPush(): Promise<PushStatus> {
  try {
    if (Platform.OS === 'web') return { registered: false, reason: 'Push alerts work in the phone app' };
    if (!Device.isDevice) return { registered: false, reason: 'Push needs a real phone' };

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Reminders and alerts',
        importance: AndroidImportance.HIGH,
      });
    }

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return { registered: false, reason: 'Notifications are turned off for Personal AI Agent' };

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return { registered: false, reason: 'Run `npx eas-cli init` to add an EAS project ID' };

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.post('/api/v1/devices', { expo_push_token: token, platform: Platform.OS });
    registeredToken = token;
    return { registered: true };
  } catch (error) {
    return { registered: false, reason: error instanceof Error ? error.message : 'Push setup failed' };
  }
}

/** Sign-out: stop this phone getting the signed-out person's alerts. Best effort, never throws;
 * call it while still signed in (it needs the session). */
export async function unregisterPush(): Promise<void> {
  if (Platform.OS === 'web' || !registeredToken) return;
  const token = registeredToken;
  registeredToken = null;
  try {
    await api.delete('/api/v1/devices', { data: { expo_push_token: token, platform: Platform.OS } });
  } catch {
    // The server drops tokens Expo reports as dead; nothing more to do here.
  }
}
