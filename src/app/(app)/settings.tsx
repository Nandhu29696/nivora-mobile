import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Pill, Row, Screen, SectionTitle, go, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import { useAuth } from '@/core/auth-store';
import { connectGoogle } from '@/core/connect';
import { useAccount, useDisconnect, useEmailExport, useIntegrations, type Integration } from '@/core/queries';
import { colors, type IconName } from '@/core/theme';

const STATUS: Record<Integration['status'], { label: string; color: string; bg: string }> = {
  active: { label: 'Connected', color: colors.accentDark, bg: colors.accentSoft },
  needs_reauth: { label: 'Reconnect', color: '#8a3220', bg: colors.dangerSoft },
  not_connected: { label: 'Not connected', color: colors.body, bg: colors.lineSoft },
  not_configured: { label: 'Unavailable', color: colors.muted, bg: colors.lineSoft },
};

const META: Record<Integration['service'], { title: string; icon: IconName; active: string; idle: string }> = {
  calendar: {
    title: 'Google Calendar', icon: 'calendar-outline',
    active: "Today's events appear in your schedule. Personal AI Agent only reads events and never changes your calendar.",
    idle: 'See your calendar events next to your tasks. Read-only: Personal AI Agent never changes your calendar.',
  },
  gmail: {
    title: 'Gmail', icon: 'mail-outline',
    active: 'Personal AI Agent sorts and summarises your email and drafts replies. Drafts are saved only when you approve. It never sends.',
    idle: 'Sort, summarise and draft replies to your email. Personal AI Agent never sends email.',
  },
};

function ServiceConnection({ item }: { item: Integration }) {
  const meta = META[item.service];
  const qc = useQueryClient();
  const disconnect = useDisconnect();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const s = STATUS[item.status];

  const connect = async () => {
    setBusy(true);
    setMessage(null);
    const outcome = await connectGoogle(item.service);
    setMessage(outcome.message);
    await Promise.all(['integrations', 'agenda', 'email'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
    setBusy(false);
  };

  return (
    <Card style={{ padding: 14, gap: 10 }}>
      <View style={styles.between}>
        <View style={styles.titleRow}>
          <Ionicons name={meta.icon} size={22} color={colors.fg} />
          <Text style={text.strong}>{meta.title}</Text>
        </View>
        <Pill label={s.label} color={s.color} bg={s.bg} />
      </View>
      <Text style={text.body}>
        {item.status === 'active'
          ? meta.active
          : item.status === 'needs_reauth'
            ? 'Google access was revoked or expired. Connect again to keep using it.'
            : item.status === 'not_configured'
              ? "This server isn't set up for Google connections yet (see the README)."
              : meta.idle}
      </Text>
      {message && <Text style={[text.muted, { color: message.includes('connected') ? colors.accentDark : colors.danger }]}>{message}</Text>}
      {disconnect.isError && <Text style={styles.error}>{errorMessage(disconnect.error)}</Text>}
      {item.status !== 'not_configured' && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {item.status === 'active' ? (
            <Button label="Disconnect" variant="secondary" disabled={disconnect.isPending}
              onPress={() => disconnect.mutate(item.service)} />
          ) : (
            <Button label={busy ? 'Opening Google…' : item.status === 'needs_reauth' ? 'Reconnect' : 'Connect'}
              icon="logo-google" disabled={busy} onPress={connect} />
          )}
        </View>
      )}
    </Card>
  );
}

function AccountSection() {
  const account = useAccount();
  const exportData = useEmailExport();
  const signOutEverywhere = useAuth((s) => s.signOutEverywhere);
  const [error, setError] = useState<string | null>(null);

  const confirmSignOutAll = () =>
    Alert.alert('Sign out everywhere?', 'Every device signed in to your account, including this one, is signed out.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out everywhere', style: 'destructive',
        onPress: () => signOutEverywhere().catch((e) => setError(errorMessage(e))) },
    ]);

  return (
    <>
      <SectionTitle>Account</SectionTitle>
      <Card>
        {account.data?.has_password && (
          <Row onPress={go('/account/password')}>
            <Ionicons name="key-outline" size={20} color={colors.fg} />
            <Text style={[text.strong, { flex: 1 }]}>Change password</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Row>
        )}
        <Row onPress={exportData.isPending ? undefined : () => exportData.mutate()}>
          <Ionicons name="download-outline" size={20} color={colors.fg} />
          <View style={{ flex: 1 }}>
            <Text style={text.strong}>Email me a copy of my data</Text>
            <Text style={text.muted}>
              {exportData.isSuccess ? `Sent to ${exportData.data.sent_to}` : 'A JSON file of everything Personal AI Agent stores about you'}
            </Text>
          </View>
          {exportData.isPending && <ActivityIndicator color={colors.accent} />}
        </Row>
        <Row onPress={confirmSignOutAll}>
          <Ionicons name="phone-portrait-outline" size={20} color={colors.fg} />
          <Text style={[text.strong, { flex: 1 }]}>Sign out of all devices</Text>
        </Row>
        <Row last onPress={go('/account/delete')}>
          <Ionicons name="trash-outline" size={20} color={colors.danger} />
          <Text style={[text.strong, { flex: 1, color: colors.danger }]}>Delete account</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Row>
      </Card>
      {(exportData.isError || error) && (
        <Text style={styles.error} accessibilityRole="alert">{error ?? errorMessage(exportData.error)}</Text>
      )}
      {account.data && (
        <Text style={text.muted}>
          Signed in with {account.data.sign_in_methods.map((m) => (m === 'password' ? 'email and password' : m === 'google' ? 'Google' : 'developer sign-in')).join(' and ')}.
        </Text>
      )}
    </>
  );
}

export default function Settings() {
  const { user, signOut } = useAuth();
  const integrations = useIntegrations();

  return (
    <Screen back title="Settings">
      <Card>
        <Row last>
          <View style={styles.avatar}><Text style={styles.avatarText}>{(user?.display_name ?? user?.email ?? '?').charAt(0).toUpperCase()}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={text.strong}>{user?.display_name ?? 'You'}</Text>
            <Text style={text.muted}>{user?.email}</Text>
          </View>
        </Row>
      </Card>

      <SectionTitle>Connections</SectionTitle>
      {integrations.isLoading ? (
        <ActivityIndicator color={colors.accent} />
      ) : integrations.isError ? (
        <Text style={styles.error}>{errorMessage(integrations.error)}</Text>
      ) : (
        integrations.data?.map((i) => <ServiceConnection key={i.service} item={i} />)
      )}

      <SectionTitle>Assistant</SectionTitle>
      <Card>
        <Row onPress={go('/brief')}>
          <Ionicons name="sunny-outline" size={20} color={colors.fg} />
          <Text style={[text.strong, { flex: 1 }]}>Morning brief</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Row>
        <Row last onPress={go('/rules')}>
          <Ionicons name="repeat-outline" size={20} color={colors.fg} />
          <Text style={[text.strong, { flex: 1 }]}>Standing rules</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Row>
      </Card>

      <SectionTitle>Alerts</SectionTitle>
      <Card>
        <Row last onPress={go('/alerts')}>
          <Ionicons name="notifications-outline" size={20} color={colors.fg} />
          <Text style={[text.strong, { flex: 1 }]}>Channels and quiet hours</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Row>
      </Card>

      <AccountSection />

      <View style={{ flexDirection: 'row', marginTop: 8 }}>
        <Button label="Sign out" variant="secondary" icon="log-out-outline" onPress={signOut} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  error: { color: colors.danger, fontSize: 13 },
});
