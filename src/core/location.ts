import * as Location from 'expo-location';
import { Platform } from 'react-native';

import { api } from '@/core/api';
import type { PlaceSearchResult } from '@/core/queries';

export type LocationPermission = 'granted' | 'denied' | 'prompt' | 'unavailable';

export class LocationError extends Error {}

const hasBrowserGeo = () => typeof navigator !== 'undefined' && !!navigator.geolocation;

/** Whether we may read the device's location, without asking. */
export async function locationPermission(): Promise<LocationPermission> {
  try {
    if (Platform.OS === 'web') {
      if (!hasBrowserGeo()) return 'unavailable';
      if (!navigator.permissions?.query) return 'prompt';
      const { state } = await navigator.permissions.query({ name: 'geolocation' });
      return state;
    }
    const { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
    if (status === 'granted') return 'granted';
    return status === 'denied' && !canAskAgain ? 'denied' : 'prompt';
  } catch {
    return 'prompt';
  }
}

/** Asks for permission if needed, then reads a rough (town-level) position once. */
async function position(): Promise<{ latitude: number; longitude: number }> {
  if (Platform.OS === 'web') {
    if (!hasBrowserGeo()) throw new LocationError('This browser can’t share your location. Search for your town instead.');
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
        (e) => reject(new LocationError(e.code === e.PERMISSION_DENIED
          ? 'Location is blocked for this site. Allow it in your browser’s site settings, or search for your town.'
          : 'Couldn’t find your location. Try again, or search for your town.')),
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
      );
    });
  }
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new LocationError('Location permission was not given. Allow it in Settings, or search for your town.');
  }
  try {
    const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 });
    const p = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    return { latitude: p.coords.latitude, longitude: p.coords.longitude };
  } catch {
    throw new LocationError('Couldn’t find your location. Try again, or search for your town.');
  }
}

/** The device's place, named by the server ("Leeds, England, United Kingdom"), ready to save. */
export async function currentPlace(): Promise<PlaceSearchResult> {
  const { latitude, longitude } = await position();
  let timezone: string | undefined;
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch { /* the server falls back to the forecast's zone */ }
  const res = await api.get<PlaceSearchResult>('/api/v1/weather/locate', { params: { latitude, longitude, timezone } });
  return res.data;
}
