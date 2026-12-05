import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TextField } from '@/components/fields';
import { Avatar } from '@/components/profile-menu';
import { Button, Card, Pill, Row, Screen, SectionTitle, go, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import { useAuth } from '@/core/auth-store';
import { isAdmin, useAccount, useUpdateProfile } from '@/core/queries';
import { colors } from '@/core/theme';

const METHOD: Record<string, string> = { password: 'Email and password', google: 'Google', dev: 'Developer sign-in' };

export default function Profile() {
  const user = useAuth((s) => s.user);
  const account = useAccount();
  const update = useUpdateProfile();
  const [name, setName] = useState(user?.display_name ?? '');
  const [phone, setPhone] = useState(user?.profile?.phone ?? '');
  const dirty = name.trim() !== (user?.display_name ?? '') || phone.trim() !== (user?.profile?.phone ?? '');

  const save = () => update.mutate({ display_name: name.trim() || undefined, phone: phone.trim() });

  return (
    <Screen title="Profile" back width="form">
      <Card style={styles.hero}>
        <Avatar user={user} size={72} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.name}>{user?.display_name ?? 'You'}</Text>
          <Text style={text.muted}>{user?.email}</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
            {(user?.roles ?? ['user']).map((r) => (
              <Pill key={r} label={r === 'admin' ? 'Admin' : 'Member'}
                color={r === 'admin' ? colors.warn : colors.accentDark} bg={r === 'admin' ? colors.warnSoft : colors.accentSoft} />
            ))}
          </View>
        </View>
      </Card>

      <SectionTitle>Your details</SectionTitle>
      <Card style={{ padding: 14, gap: 12 }}>
        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Name</Text>
          <TextField label="Name" value={name} onChangeText={setName} autoComplete="name" maxLength={200} />
        </View>
        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Phone (optional)</Text>
          <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel"
            placeholder="+44 7700 900123" maxLength={20} />
        </View>
        {update.isError && <Text style={styles.error} accessibilityRole="alert">{errorMessage(update.error)}</Text>}
        {update.isSuccess && !dirty && <Text style={styles.saved} accessibilityRole="alert">Saved</Text>}
        <View style={{ flexDirection: 'row' }}>
          <Button label={update.isPending ? 'Saving…' : 'Save changes'} disabled={!dirty || update.isPending} onPress={save} />
        </View>
      </Card>

      <SectionTitle>Account</SectionTitle>
      <Card>
        <Row>
          <Ionicons name="mail-outline" size={20} color={colors.fg} />
          <View style={{ flex: 1 }}>
            <Text style={text.strong}>Email</Text>
            <Text style={text.muted}>{user?.email}{user?.email_verified ? ' · confirmed' : ' · not confirmed yet'}</Text>
          </View>
          {!user?.email_verified && <Button label="Confirm" variant="secondary" onPress={go('/verify-email')} />}
        </Row>
        <Row>
          <Ionicons name="key-outline" size={20} color={colors.fg} />
          <View style={{ flex: 1 }}>
            <Text style={text.strong}>Signs in with</Text>
            <Text style={text.muted}>{(account.data?.sign_in_methods ?? []).map((m) => METHOD[m] ?? m).join(', ') || '…'}</Text>
          </View>
        </Row>
        <Row last>
          <Ionicons name="globe-outline" size={20} color={colors.fg} />
          <View style={{ flex: 1 }}>
            <Text style={text.strong}>Time zone</Text>
            <Text style={text.muted}>{user?.profile?.timezone ?? 'UTC'} · follows this device</Text>
          </View>
        </Row>
      </Card>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {account.data?.has_password && <Button label="Change password" variant="secondary" icon="key-outline" onPress={go('/account/password')} />}
        <Button label="Settings" variant="secondary" icon="settings-outline" onPress={go('/settings')} />
      </View>
      {isAdmin(user) && (
        <Button label="Open admin area" icon="shield-checkmark-outline" color={colors.warn} onPress={go('/admin')} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18 },
  name: { fontSize: 20, fontWeight: '700', color: colors.fg },
  label: { fontSize: 12, fontWeight: '600', color: colors.body },
  error: { color: colors.danger, fontSize: 12 },
  saved: { color: colors.accentDark, fontSize: 12, fontWeight: '600' },
});
