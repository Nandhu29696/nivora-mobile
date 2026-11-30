import { isAxiosError } from 'axios';
import { create } from 'zustand';

import { api, errorMessage, setTokenHooks } from './api';
import { getGoogleIdToken, googleSignOut } from './google';
import { deleteToken, getToken, setToken } from './token-storage';

const REFRESH_KEY = 'personal-ai-agent.refresh_token';

export type User = {
  id: string;
  email: string;
  email_verified: boolean;
  display_name: string | null;
  avatar_url: string | null;
};

type TokenPair = { access_token: string; refresh_token: string; expires_in: number; user: User };

type AuthState = {
  status: 'loading' | 'signedOut' | 'signedIn';
  user: User | null;
  /** Kept in memory only. The refresh token lives in the Keystore / Keychain (localStorage on web). */
  accessToken: string | null;
  busy: boolean;
  error: string | null;
  bootstrap: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  devLogin: () => Promise<void>;
  clearError: () => void;
  signOut: () => Promise<void>;
  /** Sign out on every device (revokes all sessions), then here. */
  signOutEverywhere: () => Promise<void>;
  /** After the account is deleted: forget local tokens without calling the server. */
  forgetLocal: () => Promise<void>;
};

let refreshing: Promise<string | null> | null = null;

export const useAuth = create<AuthState>((set, get) => {
  async function accept(pair: TokenPair) {
    await setToken(REFRESH_KEY, pair.refresh_token);
    set({ status: 'signedIn', user: pair.user, accessToken: pair.access_token, error: null });
  }

  async function clear() {
    await deleteToken(REFRESH_KEY);
    set({ status: 'signedOut', user: null, accessToken: null });
  }

  // One refresh at a time, shared by every request that hit a 401.
  function refresh(): Promise<string | null> {
    refreshing ??= (async () => {
      const stored = await getToken(REFRESH_KEY);
      if (!stored) return null;
      try {
        const { data } = await api.post<TokenPair>('/api/v1/auth/refresh', { refresh_token: stored });
        await accept(data);
        return data.access_token;
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) await clear();
        else set({ error: errorMessage(error) });
        return null;
      }
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  setTokenHooks({ getAccessToken: () => get().accessToken, refresh });

  async function run(task: () => Promise<void>) {
    set({ busy: true, error: null });
    try {
      await task();
    } catch (error) {
      set({ error: errorMessage(error) });
    } finally {
      set({ busy: false });
    }
  }

  return {
    status: 'loading',
    user: null,
    accessToken: null,
    busy: false,
    error: null,

    bootstrap: async () => {
      const token = await refresh();
      if (!token && get().status === 'loading') set({ status: 'signedOut' });
    },

    signInWithGoogle: () =>
      run(async () => {
        const idToken = await getGoogleIdToken();
        if (!idToken) return; // cancelled
        const { data } = await api.post<TokenPair>('/api/v1/auth/google', {
          id_token: idToken,
          device_label: 'mobile',
        });
        await accept(data);
      }),

    signInWithPassword: (email, password) =>
      run(async () => {
        const { data } = await api.post<TokenPair>('/api/v1/auth/login', {
          email: email.trim(),
          password,
          device_label: 'mobile',
        });
        await accept(data);
      }),

    register: (name, email, password) =>
      run(async () => {
        const { data } = await api.post<TokenPair>('/api/v1/auth/register', {
          display_name: name.trim(),
          email: email.trim(),
          password,
          device_label: 'mobile',
        });
        await accept(data);
      }),

    clearError: () => set({ error: null }),

    // Local development only: the backend refuses this outside APP_ENV=local.
    devLogin: () =>
      run(async () => {
        const { data } = await api.post<TokenPair>('/api/v1/auth/dev-login', {
          email: 'alex@example.com',
          display_name: 'Alex',
          device_label: 'dev',
        });
        await accept(data);
      }),

    signOutEverywhere: async () => {
      await api.post('/api/v1/auth/logout-all');
      await googleSignOut();
      await clear();
    },

    forgetLocal: async () => {
      await googleSignOut();
      await clear();
    },

    signOut: async () => {
      try {
        await api.post('/api/v1/auth/logout');
      } catch {
        // Still clear local state if the server is unreachable.
      }
      await googleSignOut();
      await clear();
    },
  };
});
