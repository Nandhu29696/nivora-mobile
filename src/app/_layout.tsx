import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { WEB_BACKGROUND } from '@/components/backdrop';
import { useAuth } from '@/core/auth-store';
import { colors } from '@/core/theme';

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }));
  const bootstrap = useAuth((s) => s.bootstrap);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (Platform.OS === 'web') loadWebFont();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        {/* Each screen paints its own wash (components/backdrop.tsx) and stays opaque. */}
        <ThemeProvider value={NAV_THEME}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.pageBase } }} />
        </ThemeProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

/**
 * Web only: load Inter from Google Fonts and use it for text. The selector is more specific
 * than React Native Web's text class but loses to inline styles, so icon fonts are untouched.
 * The phone app keeps the platform font.
 */
function loadWebFont() {
  const doc = (globalThis as { document?: Document }).document;
  if (!doc || doc.getElementById('pa-font')) return;
  const link = doc.createElement('link');
  link.id = 'pa-font';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap';
  doc.head.appendChild(link);
  const style = doc.createElement('style');
  style.textContent = `:root body div, :root body span, :root body input, :root body textarea, :root body button {
    font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  }
  :root body { -webkit-font-smoothing: antialiased; }
  ${WEB_BACKGROUND}`;
  doc.head.appendChild(style);
}

const NAV_THEME = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.pageBase, card: colors.surface, primary: colors.accent, text: colors.fg, border: colors.line },
};
