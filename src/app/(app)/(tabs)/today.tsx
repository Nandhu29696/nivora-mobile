import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Row, Screen, SectionTitle, go, text } from '@/components/ui';
import { useAuth } from '@/core/auth-store';
import { formatTime, tripWhen, useAgenda, useApprovals, useBrief, useEmailOverview, useForecast, useNewsFeed, usePlaces, useTaskSummary, useTrips } from '@/core/queries';
import { weatherIcon } from '@/core/weather-icons';
import { AGENTS, colors, type AgentKey } from '@/core/theme';

export default function Today() {
  const user = useAuth((s) => s.user);
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const agenda = useAgenda();
  const summary = useTaskSummary();
  const approvals = useApprovals();
  const places = usePlaces();
  const hasPlace = !!places.data?.length;
  const forecast = useForecast(null, hasPlace);
  const email = useEmailOverview();
  const newsFeed = useNewsFeed(null);
  const trips = useTrips();
  const brief = useBrief();
  const nextTrip = trips.data?.find((t) => t.state !== 'past');
  const s = summary.data;
  const stories = newsFeed.data ?? [];
  const e = email.data;
  const TILES = [
    { agent: 'task' as AgentKey, big: s ? `${s.today_open} due` : '–', small: s ? `${s.overdue} overdue` : 'Loading' },
    e?.status === 'active'
      ? { agent: 'email' as AgentKey, big: `${e.counts.needs_reply} to reply`, small: `${e.counts.bills} bills this week` }
      : { agent: 'email' as AgentKey, big: e?.status === 'needs_reauth' ? 'Reconnect' : 'Connect', small: 'Gmail' },
    { agent: 'news' as AgentKey, big: stories.length ? `${Math.min(stories.length, 30)} stories` : 'No news yet',
      small: stories[0]?.reason ?? (stories.length ? 'Picked for you' : 'Checked every 30 min') },
    nextTrip
      ? { agent: 'travel' as AgentKey, big: nextTrip.city, small: tripWhen(nextTrip) }
      : { agent: 'travel' as AgentKey, big: 'Plan a trip', small: 'Nothing planned' },
  ];
  const fc = forecast.data;
  const warning = fc?.warnings[0];
  // Today's schedule: open tasks due today and upcoming reminders, by time.
  const items = [
    ...(agenda.data?.today ?? []).filter((t) => t.status === 'open' && t.due_at)
      .map((t) => ({ key: t.id, at: t.due_at as string, title: t.title, note: t.priority === 'high' ? 'Task · high priority' : 'Task' })),
    ...(agenda.data?.reminders ?? [])
      .filter((r) => new Date(r.remind_at).toDateString() === new Date().toDateString())
      .map((r) => ({ key: r.id, at: r.remind_at, title: r.title, note: 'Reminder' })),
    ...(agenda.data?.events ?? []).filter((e) => !e.all_day)
      .map((e) => ({ key: `event-${e.id}`, at: new Date(e.start).toISOString(), title: e.title, note: e.location ? `Calendar · ${e.location}` : 'Calendar' })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const allDay = (agenda.data?.events ?? []).filter((e) => e.all_day);
  const calendar = agenda.data?.calendar_status;

  return (
    <Screen
      subtitle={date}
      title={`Good morning, ${user?.display_name ?? 'there'}`}
      right={
        <Pressable accessibilityRole="button" accessibilityLabel="Alerts" onPress={go('/alerts')} style={styles.bell}>
          <Ionicons name="notifications-outline" size={22} color={colors.fg} />
        </Pressable>
      }
    >
      {brief.data && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Morning brief: ${brief.data.headline}`}
          onPress={go('/brief')} style={styles.brief}>
          <Ionicons name="sunny-outline" size={22} color={colors.accentDark} />
          <View style={{ flex: 1 }}>
            <Text style={styles.briefSmall}>Morning brief</Text>
            <Text style={styles.briefBig}>{brief.data.headline}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.accentDark} />
        </Pressable>
      )}

      <Pressable accessibilityRole="button" onPress={go('/weather')} style={styles.weather}>
        <Ionicons name={fc ? weatherIcon(fc.current.weather_code) : 'partly-sunny-outline'} size={40} color="#fff" />
        <View style={{ flex: 1 }}>
          {!hasPlace ? (
            <>
              <Text style={styles.wBig}>Add a place for weather</Text>
              <Text style={styles.wSmall}>Get warnings for rain, wind, snow and ice</Text>
            </>
          ) : fc ? (
            <>
              <Text style={styles.wSmall}>{fc.place.label} · Weather Agent</Text>
              <Text style={styles.wBig}>{Math.round(fc.current.temperature)}° · {fc.current.summary}</Text>
              <Text style={styles.wSmall}>{warning ? warning.title : `Rain chance ${fc.current.rain_probability}% this hour`}</Text>
            </>
          ) : (
            <Text style={styles.wSmall}>{forecast.isError ? 'Forecast unavailable right now' : 'Loading forecast…'}</Text>
          )}
        </View>
      </Pressable>

      <SectionTitle>From your agents</SectionTitle>
      <View style={styles.grid}>
        {TILES.map((t) => (
          <Pressable key={t.agent} accessibilityRole="button" onPress={() => router.push(AGENTS[t.agent].href)} style={styles.tile}>
            <Text style={[styles.tileLabel, { color: AGENTS[t.agent].color }]}>{AGENTS[t.agent].short}</Text>
            <Text style={text.big}>{t.big}</Text>
            <Text style={text.muted}>{t.small}</Text>
          </Pressable>
        ))}
      </View>

      {!!approvals.data?.length && (
        <Pressable accessibilityRole="button" onPress={go('/approvals')} style={styles.approvals}>
          <Ionicons name="shield-checkmark-outline" size={20} color="#5c4400" />
          <Text style={styles.approvalsText}>{approvals.data.length} waiting for your OK</Text>
          <Ionicons name="chevron-forward" size={18} color="#5c4400" />
        </Pressable>
      )}

      {(calendar === 'not_connected' || calendar === 'needs_reauth') && (
        <Pressable accessibilityRole="button" onPress={go('/settings')} style={styles.connect}>
          <Ionicons name="calendar-outline" size={20} color={colors.accentDark} />
          <Text style={styles.connectText}>
            {calendar === 'needs_reauth' ? 'Reconnect Google Calendar to see your events' : 'Connect Google Calendar to see your events here'}
          </Text>
          <Ionicons name="chevron-forward" size={18} color={colors.accentDark} />
        </Pressable>
      )}

      <SectionTitle>Next up</SectionTitle>
      {allDay.map((e) => (
        <Text key={e.id} style={text.muted}>All day: {e.title}</Text>
      ))}
      {calendar === 'error' && <Text style={[text.muted, { color: colors.danger }]}>Couldn’t load your calendar right now.</Text>}
      {items.length ? (
        <Card>
          {items.map((item, i) => (
            <Row key={item.key} last={i === items.length - 1}>
              <Text style={[styles.time, new Date(item.at) < new Date() && { color: colors.danger }]}>{formatTime(item.at)}</Text>
              <View style={{ flex: 1 }}>
                <Text style={text.strong}>{item.title}</Text>
                <Text style={text.muted}>{item.note}</Text>
              </View>
            </Row>
          ))}
        </Card>
      ) : (
        <Text style={text.muted}>{agenda.isLoading ? 'Loading your day…' : 'Nothing else scheduled today.'}</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  brief: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, backgroundColor: colors.accentSoft },
  briefSmall: { fontSize: 12, fontWeight: '700', color: colors.accentDark, textTransform: 'uppercase', letterSpacing: 0.6 },
  briefBig: { fontSize: 15, fontWeight: '600', color: colors.fg, lineHeight: 20 },
  bell: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  weather: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16, backgroundColor: '#2a5a80' },
  wSmall: { color: '#dbe7f1', fontSize: 13 },
  wBig: { color: '#fff', fontSize: 17, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48%', gap: 4, padding: 12, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  tileLabel: { fontSize: 12, fontWeight: '700' },
  approvals: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, backgroundColor: colors.warnSoft },
  approvalsText: { flex: 1, fontSize: 15, fontWeight: '600', color: '#5c4400' },
  connect: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 14, backgroundColor: colors.accentSoft },
  connectText: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.accentDark },
  time: { width: 52, fontSize: 13, color: colors.muted, fontVariant: ['tabular-nums'] },
});
