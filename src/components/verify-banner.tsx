import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button, text } from '@/components/ui';
import { useAuth } from '@/core/auth-store';
import { colors, radius } from '@/core/theme';

/** Shown until the account's email is confirmed. Nothing is blocked; only email waits. */
export function VerifyEmailBanner() {
  const verified = useAuth((s) => s.user?.email_verified ?? true);
  if (verified) return null;
  return (
    <View style={styles.banner} accessibilityRole="summary" accessibilityLabel="Confirm your email">
      <Ionicons name="mail-unread-outline" size={22} color={colors.warn} />
      <View style={{ flex: 1, minWidth: 180, gap: 2 }}>
        <Text style={text.strong}>Confirm your email</Text>
        <Text style={text.muted}>Email alerts and emailed exports start once you enter the code we sent.</Text>
      </View>
      <View>
        <Button label="Confirm email" variant="secondary" onPress={() => router.push('/verify-email')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: 14,
    borderRadius: radius.lg, backgroundColor: colors.warnSoft, borderWidth: 1, borderColor: 'rgba(138,93,0,0.18)',
  },
});
