/**
 * Where the refresh token lives between app launches.
 *
 * Phone: the Android Keystore / iOS Keychain via expo-secure-store.
 * Web (development preview): localStorage. Any script on the page could read it there,
 * so the web build is for trying the app locally, not a hardened web client.
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const web = Platform.OS === 'web';

export async function getToken(key: string): Promise<string | null> {
  if (web) {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(key);
}

export async function setToken(key: string, value: string): Promise<void> {
  if (web) {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      // storage blocked (private mode): stay signed in for this tab only
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function deleteToken(key: string): Promise<void> {
  if (web) {
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      // nothing stored
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
