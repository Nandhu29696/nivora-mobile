import { Platform } from 'react-native';

// The Android emulator reaches the host machine at 10.0.2.2; iOS simulator and web use localhost.
const fallbackApi = Platform.OS === 'android' ? 'http://10.0.2.2:8010' : 'http://localhost:8010';

const configured = process.env.EXPO_PUBLIC_API_BASE_URL || fallbackApi;

// Release builds talk to the API over HTTPS only: tokens must never cross the network in clear.
if (!__DEV__ && !configured.startsWith('https://')) {
  throw new Error('EXPO_PUBLIC_API_BASE_URL must use https:// in release builds');
}

export const API_BASE_URL = configured;
export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
