import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, Share, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, Card, Row, Screen, SectionTitle, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import {
  formatTripDates,
  tripWhen,
  useDeleteTrip,
  usePackingList,
  useReplanTrip,
  useTrip,
  useTripForecast,
  useUpdateTrip,
  type TripDetail,
} from '@/core/queries';
import { AGENTS, colors } from '@/core/theme';
import { weatherIcon } from '@/core/weather-icons';

const GREEN = AGENTS.travel.color;

const dayLabel = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Plain-text plan for the share sheet: no links, no booking status, no home place. */
function shareText(t: TripDetail): string {
  const b = t.budget;
  const lines = [
    `${t.city} · ${formatTripDates(t.start_date, t.end_date)}`,
    `${t.nights} night${t.nights === 1 ? '' : 's'} · ${t.travellers} traveller${t.travellers === 1 ? '' : 's'}`,
    '',
    ...t.itinerary.flatMap((d, i) => [
      `Day ${i + 1} · ${dayLabel(d.date)}: ${d.title}`,
      ...[d.morning, d.afternoon, d.evening].filter(Boolean).map((x) => `  - ${x}`),
    ]),
    '',
    `Rough budget: ${b.symbol}${b.total_low.toLocaleString()}–${b.symbol}${b.total_high.toLocaleString()}`,
    'Planned with Personal AI Agent',
  ];
  return lines.join('\n');
}

function Forecast({ id }: { id: string }) {
  const fc = useTripForecast(id);
  if (fc.isLoading) return <ActivityIndicator color={GREEN} />;
  const data = fc.data;
  let message: string | null = null;
  if (!data || data.status === 'unavailable') message = 'The forecast is unavailable right now.';
  else if (data.status === 'too_far') message = `The forecast covers 16 days. Check back from ${dayLabel(data.available_from!)}.`;
  else if (data.status === 'past') message = 'This trip has ended.';
  return (
    <Card>
      {message ? (
        <Row last><Text style={[text.body, { flex: 1 }]}>{message}</Text></Row>
      ) : (
        data!.days.map((d, i) => (
          <Row key={d.date} last={i === data!.days.length - 1}>
            <Text style={[text.body, { width: 92 }]}>{dayLabel(d.date)}</Text>
            <Ionicons name={weatherIcon(d.weather_code)} size={20} color={d.severe ? colors.danger : AGENTS.weather.color} />
            <Text style={[text.body, { flex: 1 }, d.severe && { color: colors.danger, fontWeight: '600' }]}>{d.summary}</Text>
            <Text style={styles.temps}>{Math.round(d.temp_max)}° / {Math.round(d.temp_min)}°</Text>
            <Text style={[text.muted, { width: 40, textAlign: 'right' }]}>{d.rain_probability}%</Text>
          </Row>
        ))
      )}
      {data?.partial && <Row last><Text style={text.muted}>Later days appear as they come into range.</Text></Row>}
    </Card>
  );
}

function Budget({ trip }: { trip: TripDetail }) {
  const b = trip.budget;
  const max = Math.max(1, ...b.lines.map((l) => l.high));
  const money = (n: number) => `${b.symbol}${n.toLocaleString()}`;
  return (
    <Card style={{ padding: 14, gap: 10 }}>
      <View style={styles.between}>
        <Text style={text.strong}>Budget estimate</Text>
        <Text style={text.big}>{money(b.total_low)}–{money(b.total_high)}</Text>
      </View>
      {b.lines.map((l) => (
        <View key={l.category} style={{ gap: 4 }}>
          <View style={styles.between}>
            <Text style={text.body}>{l.label}</Text>
            <Text style={styles.amount}>{money(l.low)}–{money(l.high)}</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${(l.high / max) * 100}%` }]} />
          </View>
          <Text style={text.muted}>{l.basis}</Text>
        </View>
      ))}
      {b.notes.map((n) => <Text key={n} style={text.muted}>{n}</Text>)}
    </Card>
  );
}

function Packing({ trip }: { trip: TripDetail }) {
  const propose = usePackingList(trip.id);
  if (trip.state === 'past') return null;
  const status = trip.packing_status;
  if (status === 'executed') {
    return (
      <Card>
        <Row last onPress={() => router.push('/tasks')}>
          <Ionicons name="checkmark-circle" size={22} color={GREEN} />
          <Text style={[text.strong, { flex: 1 }]}>Packing list added to your tasks</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Row>
      </Card>
    );
  }
  if (status === 'proposed') {
    return (
      <Card>
        <Row last onPress={() => router.push('/approvals')}>
          <Ionicons name="time-outline" size={22} color={colors.warn} />
          <View style={{ flex: 1 }}>
            <Text style={text.strong}>Packing list waiting for your OK</Text>
            <Text style={text.muted}>Review it in Approvals before it’s added to your tasks</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Row>
      </Card>
    );
  }
  return (
    <View style={{ gap: 6 }}>
      <Button label={propose.isPending ? 'Making a list…' : 'Make packing list'} icon="bag-handle-outline" color={GREEN}
        disabled={propose.isPending} onPress={() => propose.mutate(undefined, { onSuccess: () => router.push('/approvals') })} />
      <Text style={[text.muted, { textAlign: 'center' }]}>Based on the forecast, trip length and your interests. You approve it first.</Text>
      {propose.isError && <Text style={styles.error}>{errorMessage(propose.error)}</Text>}
    </View>
  );
}

export default function Trip() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = useTrip(id);
  const update = useUpdateTrip(id);
  const replan = useReplanTrip(id);
  const remove = useDeleteTrip();
  const t = trip.data;

  if (!t) {
    return (
      <Screen title="Trip" back>
        {trip.isError ? <Text style={styles.error}>{errorMessage(trip.error)}</Text> : <ActivityIndicator color={GREEN} />}
      </Screen>
    );
  }

  const confirmDelete = () =>
    Alert.alert(`Delete the ${t.city} trip?`, 'Its plan and budget are removed. Tasks already added stay.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(t.id, { onSuccess: () => router.back() }) },
    ]);

  return (
    <Screen title={t.city} subtitle={formatTripDates(t.start_date, t.end_date)} back
      right={
        <Pressable accessibilityRole="button" accessibilityLabel="Share trip plan" style={styles.iconBtn}
          onPress={() => Share.share({ title: `Trip to ${t.city}`, message: shareText(t) }).catch(() => {})}>
          <Ionicons name="share-outline" size={22} color={colors.fg} />
        </Pressable>
      }>
      <View style={styles.hero}>
        <View style={styles.between}>
          <Text style={styles.heroText}>
            {t.nights} night{t.nights === 1 ? '' : 's'} · {t.travellers} traveller{t.travellers === 1 ? '' : 's'}
          </Text>
          <View style={styles.inDays}><Text style={styles.inDaysText}>{tripWhen(t)}</Text></View>
        </View>
        <Text style={styles.heroSmall}>{t.destination}</Text>
      </View>

      <Card>
        <Row>
          <Text style={[text.strong, { flex: 1 }]}>Transport booked</Text>
          <Switch accessibilityLabel="Transport booked" value={t.flights_booked} trackColor={{ true: GREEN }}
            onValueChange={(v) => update.mutate({ flights_booked: v })} />
        </Row>
        <Row last>
          <Text style={[text.strong, { flex: 1 }]}>Stay booked</Text>
          <Switch accessibilityLabel="Stay booked" value={t.stay_booked} trackColor={{ true: GREEN }}
            onValueChange={(v) => update.mutate({ stay_booked: v })} />
        </Row>
      </Card>
      {update.isError && <Text style={styles.error}>{errorMessage(update.error)}</Text>}

      <SectionTitle>Forecast</SectionTitle>
      <Forecast id={t.id} />

      <SectionTitle>Budget</SectionTitle>
      <Budget trip={t} />

      <SectionTitle>Plan</SectionTitle>
      <Card>
        {t.itinerary.map((d, i) => (
          <View key={d.date} style={[styles.day, i < t.itinerary.length - 1 && styles.divider]}>
            <Text style={[styles.dayLabel, { color: GREEN }]}>Day {i + 1} · {dayLabel(d.date)}</Text>
            <Text style={text.strong}>{d.title}</Text>
            {[d.morning, d.afternoon, d.evening].filter(Boolean).map((part, j) => (
              <Text key={j} style={text.body}>{['Morning', 'Afternoon', 'Evening'][j]}: {part}</Text>
            ))}
          </View>
        ))}
      </Card>
      <View style={styles.between}>
        <Text style={[text.muted, { flex: 1 }]}>
          {t.itinerary_generated_by === 'llm' ? 'Drafted by Personal AI Agent’s model. Check opening times.' : 'A simple plan from your interests.'}
        </Text>
        <Pressable accessibilityRole="button" disabled={replan.isPending} onPress={() => replan.mutate()} hitSlop={8}>
          {replan.isPending ? <ActivityIndicator color={GREEN} /> : <Text style={styles.link}>Plan again</Text>}
        </Pressable>
      </View>

      <Packing trip={t} />

      <SectionTitle>Book on the provider’s site</SectionTitle>
      <Card>
        {t.links.map((l, i) => (
          <Row key={l.url} last={i === t.links.length - 1} onPress={() => WebBrowser.openBrowserAsync(l.url)}>
            <Ionicons name={l.kind === 'stay' ? 'bed-outline' : 'airplane-outline'} size={20} color={GREEN} />
            <Text style={[text.strong, { flex: 1 }]}>{l.name}</Text>
            <Ionicons name="open-outline" size={18} color={colors.muted} />
          </Row>
        ))}
      </Card>
      <Text style={text.muted}>
        These open a search with your dates. Personal AI Agent never books or pays; mark bookings above when you’ve made them.
        {!t.home && ' Add a home place in Weather to estimate the cost of getting there.'}
      </Text>

      <Pressable accessibilityRole="button" onPress={confirmDelete} style={styles.delete}>
        <Text style={styles.deleteText}>Delete trip</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  hero: { backgroundColor: GREEN, borderRadius: 16, padding: 16, gap: 6 },
  heroText: { fontSize: 15, fontWeight: '700', color: '#fff' },
  heroSmall: { fontSize: 12, color: '#e2eed8' },
  inDays: { backgroundColor: '#fff', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  inDaysText: { fontSize: 11, fontWeight: '700', color: GREEN },
  temps: { fontSize: 13, fontWeight: '600', color: colors.fg, fontVariant: ['tabular-nums'] },
  amount: { fontSize: 13, fontWeight: '600', color: colors.fg, fontVariant: ['tabular-nums'] },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.lineSoft, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 4, backgroundColor: GREEN },
  day: { padding: 14, gap: 4 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  dayLabel: { fontSize: 11, fontWeight: '700' },
  link: { color: colors.accentDark, fontWeight: '600', fontSize: 13 },
  error: { color: colors.danger, fontSize: 12 },
  delete: { minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  deleteText: { color: colors.danger, fontWeight: '600', fontSize: 14 },
});
