import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { PagedList } from '@/components/pager';
import { Button, Card, Row, Screen, SectionTitle, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import { useResponsive } from '@/core/responsive';
import { formatTripDates, tripWhen, useSuggestions, useTrips, type Suggestion, type TripSummary } from '@/core/queries';
import { AGENTS, colors } from '@/core/theme';

const GREEN = AGENTS.travel.color;

function NextTrip({ trip }: { trip: TripSummary }) {
  const chips = [
    `${trip.nights} night${trip.nights === 1 ? '' : 's'}`,
    `${trip.travellers} traveller${trip.travellers === 1 ? '' : 's'}`,
    trip.flights_booked ? 'Transport booked' : 'Transport not booked',
    ...(trip.nights > 0 ? [trip.stay_booked ? 'Stay booked' : 'Stay not booked'] : []),
  ];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open trip to ${trip.city}`}
      onPress={() => router.push(`/trip/${trip.id}`)} style={styles.trip}>
      <View style={styles.between}>
        <View style={{ flex: 1 }}>
          <Text style={styles.city}>{trip.city}</Text>
          <Text style={styles.tripSmall}>{formatTripDates(trip.start_date, trip.end_date)}</Text>
        </View>
        <View style={styles.inDays}><Text style={styles.inDaysText}>{tripWhen(trip)}</Text></View>
      </View>
      <View style={styles.chips}>
        {chips.map((c) => <View key={c} style={styles.chip}><Text style={styles.chipText}>{c}</Text></View>)}
      </View>
    </Pressable>
  );
}

function TripRow({ trip, last }: { trip: TripSummary; last: boolean }) {
  return (
    <Row last={last} onPress={() => router.push(`/trip/${trip.id}`)}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={text.strong}>{trip.city}</Text>
        <Text style={text.muted}>{formatTripDates(trip.start_date, trip.end_date)} · {tripWhen(trip)}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Row>
  );
}

function Idea({ s, last }: { s: Suggestion; last: boolean }) {
  const open = () => router.push({
    pathname: '/trip/new',
    params: { name: s.name, lat: String(s.latitude), lon: String(s.longitude), tz: s.timezone, cc: s.country_code },
  });
  return (
    <Row last={last} onPress={open}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={text.strong}>{s.name}</Text>
        <Text style={text.body}>{s.blurb}</Text>
        <Text style={[text.muted, { color: GREEN }]}>{s.reason}</Text>
      </View>
      <Ionicons name="add-circle-outline" size={22} color={GREEN} />
    </Row>
  );
}

export default function Travel() {
  const { wide } = useResponsive();
  const trips = useTrips();
  const nextMonth = ((new Date().getMonth() + 1) % 12) + 1;
  const ideas = useSuggestions(nextMonth, []);
  const all = trips.data ?? [];
  const current = all.filter((t) => t.state !== 'past');
  const past = all.filter((t) => t.state === 'past');
  const [next, ...later] = current;

  const tripOverview = trips.isLoading ? (
    <ActivityIndicator color={GREEN} />
  ) : trips.isError ? (
    <Text style={styles.error}>{errorMessage(trips.error)}</Text>
  ) : next ? (
    <NextTrip trip={next} />
  ) : (
    <Card style={{ padding: 16, gap: 10 }}>
      <Text style={text.strong}>Plan your next trip</Text>
      <Text style={text.body}>
        Personal AI Agent estimates a budget, drafts a day-by-day plan, checks the forecast and can add a packing list to your tasks.
      </Text>
      <Button label="Plan a trip" icon="airplane-outline" color={GREEN} onPress={() => router.push('/trip/new')} />
    </Card>
  );
  const upcomingTrips = later.length > 0 && (
    <>
      <SectionTitle>Also coming up</SectionTitle>
      <PagedList items={later} size={8} noun="trips" render={(t, last) => <TripRow key={t.id} trip={t} last={last} />} />
    </>
  );
  const ideasPanel = !!ideas.data?.length && (
    <>
      <SectionTitle>Ideas for next month</SectionTitle>
      <Card>{ideas.data.slice(0, 4).map((s, i, arr) => <Idea key={s.name} s={s} last={i === arr.length - 1} />)}</Card>
    </>
  );
  const pastTrips = past.length > 0 && (
    <>
      <SectionTitle>Past trips</SectionTitle>
      <PagedList items={past} size={8} noun="trips" render={(t, last) => <TripRow key={t.id} trip={t} last={last} />} />
    </>
  );

  return (
    <Screen
      width={wide ? 'full' : 'content'}
      title="Travel"
      subtitle="Travel Agent"
      right={
        <Pressable accessibilityRole="button" accessibilityLabel="Plan a trip" onPress={() => router.push('/trip/new')} style={styles.iconBtn}>
          <Ionicons name="add" size={26} color={colors.fg} />
        </Pressable>
      }
    >
      <View style={[styles.layout, wide && styles.layoutWide]}>
        <View style={[styles.primary, wide && styles.primaryWide]}>
          {tripOverview}
          {upcomingTrips}
          {!wide && ideasPanel}
          {!wide && pastTrips}
        </View>
        {wide && <View style={styles.aside}>{ideasPanel}{pastTrips}</View>}
      </View>

      <Text style={[text.muted, { textAlign: 'center' }]}>
        Personal AI Agent plans and compares. Booking and payment happen on the provider’s site.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  layout: { gap: 18 },
  layoutWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 22 },
  primary: { gap: 14 },
  primaryWide: { flex: 1, minWidth: 0 },
  aside: { width: 340, gap: 14 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  trip: { backgroundColor: GREEN, borderRadius: 16, padding: 16, gap: 10 },
  city: { fontSize: 20, fontWeight: '700', color: '#fff' },
  tripSmall: { fontSize: 12, color: '#e2eed8' },
  inDays: { backgroundColor: '#fff', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  inDaysText: { fontSize: 11, fontWeight: '700', color: GREEN },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: '#355a1b', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  chipText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  error: { color: colors.danger, fontSize: 12 },
});
