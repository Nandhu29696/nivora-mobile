import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { api, errorMessage } from './api';
import { startGoogleConnect, type Integration } from './queries';

export type ConnectOutcome = { ok: boolean; message: string };

const NAMES: Record<Integration['service'], string> = { calendar: 'Google Calendar', gmail: 'Gmail' };

const REASONS: Record<string, string> = {
  permission_not_granted: 'Personal AI Agent needs every permission on that screen. Try again and leave the boxes ticked.',
  access_denied: 'Google denied access. If this app is in testing, add your account under Google Auth Platform → Audience → Test users, then try again.',
  exchange_failed: "Google didn't accept the sign-in. Try again.",
  no_refresh_token: "Google didn't give lasting access. Remove Personal AI Agent at myaccount.google.com/permissions and try again.",
  account_unavailable: "Couldn't identify the Google account. Please try connecting again and choose an account.",
};

export async function connectedOutcome(service: Integration['service']): Promise<ConnectOutcome> {
  if (service !== 'gmail') return { ok: true, message: `${NAMES[service]} connected.` };
  try {
    const { data } = await api.post<{
      new_messages: number;
      status: 'not_connected' | 'active' | 'needs_reauth';
      last_error: string | null;
    }>('/api/v1/email/sync');
    if (data.status !== 'active' || data.last_error) {
      return {
        ok: false,
        message: data.last_error ?? 'Gmail connected, but the first sync needs attention.',
      };
    }
    const count = data.new_messages;
    return {
      ok: true,
      message: count
        ? `Gmail connected. Synced ${count} recent email${count === 1 ? '' : 's'}.`
        : 'Gmail connected. Recent email is up to date.',
    };
  } catch (error) {
    return { ok: false, message: `Gmail connected, but sync failed: ${errorMessage(error)}` };
  }
}

async function checkConnectionAfterBrowserClose(
  service: Integration['service'],
): Promise<ConnectOutcome> {
  try {
    const { data } = await api.get<Integration[]>('/api/v1/integrations');
    if (data.some((item) => item.service === service && item.status === 'active')) {
      return connectedOutcome(service);
    }
    return { ok: false, message: 'Connection cancelled.' };
  } catch (error) {
    return { ok: false, message: `Couldn't verify the Google connection: ${errorMessage(error)}` };
  }
}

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
  if (Platform.OS === 'web') {
    window.location.assign(url);
    return { ok: false, message: 'Redirecting to Google…' };
  }
  const result = await WebBrowser.openAuthSessionAsync(url, returnTo);
  if (result.type !== 'success') return checkConnectionAfterBrowserClose(service);

  return returnOutcome(service, Linking.parse(result.url).queryParams ?? {});
}

/**
 * The app's part after Google: the server only connects once this signed-in app confirms
 * with the one-time `finish` code, so a link someone else started can't connect their
 * account to yours (or yours to theirs).
 */
async function confirmConnection(service: Integration['service'], finish: string): Promise<ConnectOutcome> {
  try {
    const { data } = await api.post<{ status: 'connected' | 'error'; reason: string | null }>(
      '/api/v1/integrations/google/finish', { finish });
    if (data.status === 'connected') return connectedOutcome(service);
    return { ok: false, message: REASONS[data.reason ?? ''] ?? 'Connecting failed. Try again.' };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

/** What the server's redirect back to the app means (`?status=…&reason=…`). */
export function returnOutcome(
  service: Integration['service'],
  params: Record<string, unknown>,
): Promise<ConnectOutcome> | ConnectOutcome {
  if (params.status === 'confirm' && typeof params.finish === 'string') return confirmConnection(service, params.finish);
  if (params.status === 'connected') return connectedOutcome(service);
  if (params.status === 'cancelled') return { ok: false, message: 'Connection cancelled.' };
  const reason = typeof params.reason === 'string' ? params.reason : '';
  return { ok: false, message: REASONS[reason] ?? 'Connecting failed. Try again.' };
}
