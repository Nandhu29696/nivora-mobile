import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, Card, Row, Screen, SectionTitle, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import { useBrief, useBriefSettings, useSendBriefNow, useUpdateBriefSettings } from '@/core/queries';
import { useResponsive } from '@/core/responsive';
import { AGENTS, colors, type AgentKey } from '@/core/theme';

const TIMES = ['06:00:00', '06:30:00', '07:00:00', '07:30:00', '08:00:00', '09:00:00'];
const SECTIONS: { key: string; label: string }[] = [
  { key: 'tasks', label: 'Tasks and calendar' }, { key: 'weather', label: 'Weather' },
  { key: 'email', label: 'Email' }, { key: 'news', label: 'News' }, { key: 'travel', label: 'Travel' },
];

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress}
      style={[styles.chip, active && { backgroundColor: colors.accent, borderColor: colors.accent }]}>
      <Text style={[styles.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export default function BriefScreen() {
  const { wide } = useResponsive();
  const brief = useBrief();
  const settings = useBriefSettings();
  const update = useUpdateBriefSettings();
  const sendNow = useSendBriefNow();
  const b = brief.data;
  const s = settings.data;

  return (
    <Screen title="Morning brief" back subtitle={s?.brief_enabled ? `Every day at ${s.brief_time.slice(0, 5)}` : 'Off'}>
      {/* Wide web windows: the brief on the left, its settings beside it. */}
      <View style={wide ? styles.columns : styles.stack}>
      <View style={wide ? styles.main : styles.stack}>
      {brief.isLoading ? (
        <ActivityIndicator color={colors.accent} />
      ) : brief.isError ? (
        <Text style={styles.error}>{errorMessage(brief.error)}</Text>
      ) : b ? (
        <>
          <View style={styles.hero}>
            <Text style={styles.heroSmall}>{b.sent ? 'Sent today' : 'Preview: what your brief says right now'}</Text>
            <Text style={styles.heroBig}>{b.headline}</Text>
          </View>
          <Card>
            {b.sections.map((sec, i) => {
              const agent = AGENTS[(sec.agent in AGENTS ? sec.agent : 'notification') as AgentKey];
              return (
                <Row key={sec.key} last={i === b.sections.length - 1}
                  onPress={sec.key === 'approvals' ? () => router.push('/approvals') : () => router.push(agent.href)}>
                  <Ionicons name={agent.icon} size={20} color={agent.color} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={text.strong}>{sec.title}</Text>
                    {sec.lines.map((l) => <Text key={l} style={text.body}>{l}</Text>)}
                  </View>
                </Row>
              );
            })}
          </Card>
        </>
      ) : null}
      </View>

      <View style={wide ? styles.side : styles.stack}>
      <SectionTitle>Settings</SectionTitle>
      {s && (
        <Card style={{ padding: 14, gap: 12 }}>
          <View style={styles.between}>
            <Text style={text.strong}>Send me a brief every day</Text>
            <Switch accessibilityLabel="Daily morning brief" value={s.brief_enabled} trackColor={{ true: colors.accent }}
              onValueChange={(v) => update.mutate({ brief_enabled: v })} />
          </View>
          {s.brief_enabled && (
            <>
              <Text style={text.muted}>At</Text>
              <View style={styles.wrap}>
                {TIMES.map((t) => (
                  <Chip key={t} label={t.slice(0, 5)} active={s.brief_time === t} onPress={() => update.mutate({ brief_time: t })} />
                ))}
              </View>
              <Text style={text.muted}>Include</Text>
              <View style={styles.wrap}>
                {SECTIONS.map((sec) => {
                  const on = s.brief_sections.includes(sec.key);
                  return (
                    <Chip key={sec.key} label={sec.label} active={on} onPress={() => update.mutate({
                      brief_sections: on ? s.brief_sections.filter((k) => k !== sec.key) : [...s.brief_sections, sec.key],
                    })} />
                  );
                })}
              </View>
              <Text style={text.muted}>Actions waiting for your OK are always included. Choose push, email or WhatsApp in Alerts → What goes where.</Text>
            </>
          )}
          {update.isError && <Text style={styles.error}>{errorMessage(update.error)}</Text>}
        </Card>
      )}

      <View style={{ flexDirection: 'row' }}>
        <Button label={sendNow.isPending ? 'Sending…' : 'Send me one now'} icon="paper-plane-outline" variant="secondary"
          disabled={sendNow.isPending} onPress={() => sendNow.mutate()} />
      </View>
      {sendNow.isSuccess && <Text style={text.muted} accessibilityRole="alert">Sent on your Morning brief channels.</Text>}
      {sendNow.isError && <Text style={styles.error}>{errorMessage(sendNow.error)}</Text>}
      </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', gap: 24, alignItems: 'flex-start' },
  main: { flex: 3, minWidth: 0, gap: 16 },
  side: { flex: 2, minWidth: 0, gap: 16 },
  stack: { gap: 16 },
  hero: { backgroundColor: colors.accent, borderRadius: 16, padding: 16, gap: 6 },
  heroSmall: { fontSize: 12, color: '#d6efea' },
  heroBig: { fontSize: 17, fontWeight: '700', color: '#fff', lineHeight: 23 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: 99, justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.fg },
  error: { color: colors.danger, fontSize: 12 },
});
