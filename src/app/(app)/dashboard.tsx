import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AgentIcon, Button, Card, Pill, Row, Screen, go, text } from '@/components/ui';
import { api } from '@/core/api';
import { useAuth } from '@/core/auth-store';
import { tripWhen, useApprovals, useEmailOverview, useForecast, useNewsFeed, useNotifications, usePlaces, useTaskSummary, useTrips } from '@/core/queries';
import { agentStatus } from '@/core/sample-data';
import { useInTopNav } from '@/components/web-shell';
import { useResponsive } from '@/core/responsive';
import { AGENT_ORDER, AGENTS, colors, type AgentKey } from '@/core/theme';

type AgentInfo = { name: AgentKey; title: string; phase: number; max_autonomy: string };

const TONES = {
  ok: { color: colors.accentDark, bg: colors.accentSoft },
  warn: { color: colors.warn, bg: colors.warnSoft },
  danger: { color: '#8a3220', bg: colors.dangerSoft },
};

export default function Dashboard() {
  const { wide, xl } = useResponsive();
  const inTopNav = useInTopNav();
  const user = useAuth((s) => s.user);
  // Live from the backend: which agents exist and which phase each ships in.
  const agents = useQuery({
    queryKey: ['agents'],
    queryFn: async () => (await api.get<AgentInfo[]>('/api/v1/agents')).data,
  });
  const phaseOf = (key: AgentKey) => agents.data?.find((a) => a.name === key)?.phase;
  const approvals = useApprovals();
  const summary = useTaskSummary();
  const history = useNotifications();
  const todayKey = new Date().toDateString();
  const alertsToday = history.data?.filter((n) => new Date(n.created_at).toDateString() === todayKey).length;

  const places = usePlaces();
  const forecast = useForecast(null, !!places.data?.length);
  const email = useEmailOverview();
  const newsFeed = useNewsFeed(null);
  const trips = useTrips();

  // Live status for every agent; placeholders only while loading.
  const status = { ...agentStatus };
  if (trips.data) {
    const next = trips.data.find((t) => t.state !== 'past');
    const missing = next ? [!next.flights_booked && 'transport', next.nights > 0 && !next.stay_booked && 'stay'].filter(Boolean) : [];
    status.travel = !next
      ? { line: 'No trips planned', badge: 'Active', tone: 'ok' }
      : { line: `${next.city} · ${tripWhen(next).toLowerCase()}${missing.length ? ` · ${missing.join(' and ')} not booked` : ''}`,
          badge: missing.length && next.days_until <= 14 ? 'To book' : 'Active', tone: missing.length && next.days_until <= 14 ? 'warn' : 'ok' };
  }
  if (newsFeed.data) {
    const top = newsFeed.data[0];
    status.news = top
      ? { line: `${newsFeed.data.length} stories · ${top.title}`, badge: 'Active', tone: 'ok' }
      : { line: 'No stories yet; checked every 30 minutes', badge: 'Active', tone: 'ok' };
  }
  if (places.data) {
    const fc = forecast.data;
    const warning = fc?.warnings[0];
    status.weather = !places.data.length
      ? { line: 'Add a place to get forecasts and warnings', badge: 'Set up', tone: 'warn' }
      : fc
        ? { line: `${fc.place.label} ${Math.round(fc.current.temperature)}° · ${warning ? warning.title : fc.current.summary}`,
            badge: warning ? 'Warning' : 'Active', tone: warning ? 'warn' : 'ok' }
        : { line: forecast.isError ? 'Forecast unavailable' : 'Loading forecast…', badge: 'Active', tone: 'ok' };
  }
  if (email.data) {
    const e = email.data;
    status.email = e.status === 'active'
      ? { line: `${e.counts.needs_reply} need a reply · ${e.counts.bills} bills`, badge: 'Active', tone: 'ok' }
      : { line: e.status === 'needs_reauth' ? 'Gmail access expired' : 'Connect Gmail to get started',
          badge: e.status === 'needs_reauth' ? 'Reconnect' : 'Set up', tone: e.status === 'needs_reauth' ? 'danger' : 'warn' };
  }
  if (summary.data) {
    const s = summary.data;
    status.task = {
      line: `${s.today_open} due today · ${s.overdue} overdue`,
      badge: s.overdue ? `${s.overdue} overdue` : 'Active',
      tone: s.overdue ? 'danger' : 'ok',
    };
  }
  if (alertsToday !== undefined) {
    const held = history.data?.filter((n) => n.status === 'pending' && n.held_for_quiet_hours).length ?? 0;
    status.notification = {
      line: `${alertsToday} alerts today${held ? ` · ${held} held for quiet hours` : ''}`,
      badge: 'Active',
      tone: 'ok',
    };
  }

  return (
    <Screen
      subtitle={`Hi ${user?.display_name ?? 'there'}`}
      title="Your agents"
      right={inTopNav ? undefined : (
        <Pressable accessibilityRole="button" accessibilityLabel="Alerts" onPress={go('/alerts')} style={styles.round}>
          <Ionicons name="notifications-outline" size={22} color={colors.fg} />
        </Pressable>
      )}
    >
      <View style={styles.stats}>
        <Pressable accessibilityRole="button" onPress={go('/approvals')} style={[styles.stat, { backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }]}>
          <Text style={text.big}>{approvals.data?.length ?? '–'}</Text>
          <Text style={[styles.statLabel, { color: '#5c4400' }]}>Need your OK</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={go('/alerts')} style={styles.stat}>
          <Text style={text.big}>{alertsToday ?? '–'}</Text>
          <Text style={styles.statLabel}>Alerts today</Text>
        </Pressable>
        <View style={styles.stat}>
          <Text style={text.big}>{agents.data ? `${agents.data.length}/6` : '–'}</Text>
          <Text style={styles.statLabel}>Agents on</Text>
        </View>
      </View>

      {agents.isError && (
        <Text style={[text.muted, { color: colors.danger }]}>
          Couldn’t load agents from the server. Showing sample status.
        </Text>
      )}

      {(() => {
        const rows = AGENT_ORDER.map((key, i) => {
          const row = status[key];
          const phase = phaseOf(key);
          return (
            <Row key={key} last={wide || i === AGENT_ORDER.length - 1} onPress={() => router.push(AGENTS[key].href)}>
              <AgentIcon agent={key} />
              <View style={{ flex: 1 }}>
                <Text style={text.strong}>{AGENTS[key].title}</Text>
                <Text style={text.muted} numberOfLines={wide ? 2 : undefined}>{row.line}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Pill label={row.badge} {...TONES[row.tone]} />
                {phase !== undefined && <Text style={styles.phase}>Phase {phase}</Text>}
              </View>
            </Row>
          );
        });
        // Wide web windows: one card per agent, two or three across. Phones: one list.
        return wide ? (
          <View style={styles.agentGrid}>
            {rows.map((r, i) => <Card key={AGENT_ORDER[i]} style={{ width: xl ? '32.4%' : '49%' }}>{r}</Card>)}
          </View>
        ) : (
          <Card>{rows}</Card>
        );
      })()}

      <View style={{ flexDirection: 'row' }}>
        <Button label="Open today's brief" icon="arrow-forward" onPress={go('/today')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  agentGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  headerActions: { flexDirection: 'row', gap: 8 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  avatar: { backgroundColor: colors.accent, borderColor: colors.accent },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, padding: 12, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, gap: 2 },
  statLabel: { fontSize: 12, fontWeight: '600', color: colors.muted },
  phase: { fontSize: 12, color: colors.muted },
});
