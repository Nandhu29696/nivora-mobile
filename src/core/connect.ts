import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { errorMessage } from './api';
import { startGoogleConnect, type Integration } from './queries';

export type ConnectOutcome = { ok: boolean; message: string };

const NAMES: Record<Integration['service'], string> = { calendar: 'Google Calendar', gmail: 'Gmail' };

const REASONS: Record<string, string> = {
  permission_not_granted: 'Personal AI Agent needs every permission on that screen. Try again and leave the boxes ticked.',
  exchange_failed: "Google didn't accept the sign-in. Try again.",
  no_refresh_token: "Google didn't give lasting access. Remove Personal AI Agent at myaccount.google.com/permissions and try again.",
};

/**
 * Opens Google's consent screen in an auth browser (Custom Tabs / ASWebAuthenticationSession).
 * The backend handles the callback and sends the browser back to this app link.
 */
export async function connectGoogle(service: Integration['service']): Promise<ConnectOutcome> {
  const returnTo = Linking.createURL('integrations');
  let url: string;
  try {
    url = await startGoogleConnect(service, returnTo);
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
  const result = await WebBrowser.openAuthSessionAsync(url, returnTo);
  if (result.type !== 'success') return { ok: false, message: 'Connection cancelled.' };

  const params = Linking.parse(result.url).queryParams ?? {};
  if (params.status === 'connected') return { ok: true, message: `${NAMES[service]} connected.` };
  if (params.status === 'cancelled') return { ok: false, message: 'Connection cancelled.' };
  const reason = typeof params.reason === 'string' ? params.reason : '';
  return { ok: false, message: REASONS[reason] ?? 'Connecting failed. Try again.' };
}
