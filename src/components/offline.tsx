import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { useAuth } from '@/core/auth-store';
import { colors } from '@/core/theme';

const RETRY_MS = 20_000;

/** The phone is signed in but the server can't be reached: keep the sign-in and try again. */
export function Offline() {
  const bootstrap = useAuth((s) => s.bootstrap);
  const busy = useAuth((s) => s.status === 'loading');
  useEffect(() => {
    const t = setInterval(() => { void bootstrap(); }, RETRY_MS);
    return () => clearInterval(t);
  }, [bootstrap]);
  return (
    <View style={styles.root} accessibilityLiveRegion="polite">
      <Ionicons name="cloud-offline-outline" size={40} color={colors.muted} />
      <Text style={styles.title}>Can’t reach Personal AI Agent</Text>
      <Text style={styles.body}>Check your connection. You’re still signed in, and it will try again on its own.</Text>
      <View style={{ width: 200 }}>
        <Button label={busy ? 'Trying…' : 'Try again'} icon="refresh" disabled={busy} onPress={() => { void bootstrap(); }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, backgroundColor: colors.pageBase },
  title: { fontSize: 18, fontWeight: '600', color: colors.fg, textAlign: 'center' },
  body: { fontSize: 14, color: colors.muted, textAlign: 'center', maxWidth: 320 },
});
