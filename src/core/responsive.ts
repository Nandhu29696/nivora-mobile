import { Platform, useWindowDimensions } from 'react-native';

/**
 * The web is always a website (top bar, page width, footer) at every window size; `wide` only
 * decides multi-column layouts inside it. The phone app always uses the app layout.
 */
export const WIDE_MIN = 900;
export const MEDIUM_MIN = 640;
export const XL_MIN = 1280;
export const CONTENT_MAX = 1240; // most screens: the same width as the website top bar, so edges line up
export const FORM_MAX = 680; // forms and settings stay readable
export const FULL_MAX = 1240; // dense pages (tables, admin): also the top bar's width

export function useResponsive() {
  const { width } = useWindowDimensions();
  const web = Platform.OS === 'web';
  const wide = web && width >= WIDE_MIN;
  const xl = web && width >= XL_MIN;
  const medium = web && width >= MEDIUM_MIN; // tablets and small windows: two columns of cards
  // Today has four tiles: 2 across, or 4 on extra-wide windows (never 3, which strands one).
  return { web, wide, xl, medium, width, tileColumns: xl ? 4 : 2 };
}

/** "Good morning / afternoon / evening" for the current local time. */
export function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'Good evening';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
