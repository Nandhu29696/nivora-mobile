import { Redirect, Stack } from 'expo-router';
import { useEffect } from 'react';

import { api } from '@/core/api';
import { useAuth } from '@/core/auth-store';
import { WebShell } from '@/components/web-shell';
import { registerForPush, usePushStatus } from '@/core/push';
import { useResponsive } from '@/core/responsive';
import { colors } from '@/core/theme';

/** Everything in (app) needs a signed-in user. */
export default function SignedInLayout() {
  const status = useAuth((s) => s.status);
  const userId = useAuth((s) => s.user?.id);
  const { web } = useResponsive();

  useEffect(() => {
    if (!userId) return;
    // The phone's time zone drives "today" and quiet hours on the server.
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    api.patch('/api/v1/me', { timezone }).catch(() => {});
    registerForPush().then((result) => usePushStatus.setState({ status: result }));
  }, [userId]);

  if (status === 'loading') return null;
  if (status === 'signedOut') return <Redirect href="/login" />;
  const stack = <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.pageBase } }} />;
  // The web is a website at every width: its top bar sits above every signed-in page.
  return web ? <WebShell>{stack}</WebShell> : stack;
}
