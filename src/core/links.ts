import { router, type Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

/**
 * Open where a notification points: an https article in the browser (a new tab on the
 * website, the in-app browser on phones), or an app path like "/news" in the app.
 * Anything else is ignored.
 */
export function openLink(url: string | null | undefined) {
  if (!url) return;
  if (url.startsWith('https://')) {
    if (Platform.OS === 'web') globalThis.open?.(url, '_blank', 'noopener,noreferrer');
    else void WebBrowser.openBrowserAsync(url);
    return;
  }
  if (url.startsWith('/')) router.push(url as Href);
}
