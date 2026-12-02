import { Platform, useWindowDimensions } from 'react-native';

/** Web layouts adapt to the window; the phone app always uses the compact layout. */
export const WIDE_MIN = 900;
export const XL_MIN = 1280;
export const CONTENT_MAX = 1100; // most screens on a wide window
export const FORM_MAX = 680; // forms and settings stay readable
export const FULL_MAX = 1400; // dense pages: tables with a side panel

export function useResponsive() {
  const { width } = useWindowDimensions();
  const web = Platform.OS === 'web';
  const wide = web && width >= WIDE_MIN;
  const xl = web && width >= XL_MIN;
  // Today has four tiles: 2 across, or 4 on extra-wide windows (never 3, which strands one).
  return { web, wide, xl, width, tileColumns: xl ? 4 : 2 };
}

/** "Good morning / afternoon / evening" for the current local time. */
export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'Good evening';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
