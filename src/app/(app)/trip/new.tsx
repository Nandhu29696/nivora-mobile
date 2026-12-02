import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, Row, Screen, SectionTitle, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import { searchPlaces, useCreateTrip, useTravelInterests, type BudgetStyle, type PlaceSearchResult } from '@/core/queries';
import { AGENTS, colors } from '@/core/theme';

const GREEN = AGENTS.travel.color;
const STYLES: { key: BudgetStyle; label: string }[] = [
  { key: 'budget', label: 'Budget' }, { key: 'mid', label: 'Mid-range' }, { key: 'comfort', label: 'Comfort' },
];

/** Local calendar date as YYYY-MM-DD. */
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const parse = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return iso(d) === s.trim() ? d : null;
};

function quickStarts(): { label: string; date: Date }[] {
  const today = new Date();
  const toFriday = (5 - today.getDay() + 7) % 7 || 7;
  return [
    { label: 'Next weekend', date: addDays(today, toFriday) },
    { label: 'In 2 weeks', date: addDays(today, 14) },
    { label: 'In a month', date: addDays(today, 30) },
  ];
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress}
      style={[styles.chip, active && { backgroundColor: GREEN, borderColor: GREEN }]}>
      <Text style={[styles.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <View style={styles.between}>
      <Text style={text.strong}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Fewer ${label.toLowerCase()}`} disabled={value <= min}
          onPress={() => onChange(value - 1)} style={[styles.stepBtn, value <= min && { opacity: 0.4 }]}>
          <Ionicons name="remove" size={20} color={colors.fg} />
        </Pressable>
        <Text style={styles.stepValue} accessibilityLabel={`${label}: ${value}`}>{value}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`More ${label.toLowerCase()}`} disabled={value >= max}
          onPress={() => onChange(value + 1)} style={[styles.stepBtn, value >= max && { opacity: 0.4 }]}>
          <Ionicons name="add" size={20} color={colors.fg} />
        </Pressable>
      </View>
    </View>
  );
}

export default function NewTrip() {
  const params = useLocalSearchParams<{ name?: string; lat?: string; lon?: string; tz?: string; cc?: string }>();
  const [place, setPlace] = useState<PlaceSearchResult | null>(
    params.name && params.lat && params.lon
      ? { name: params.name, latitude: Number(params.lat), longitude: Number(params.lon), timezone: params.tz ?? 'UTC', country_code: params.cc ?? null }
      : null,
  );
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [start, setStart] = useState(iso(addDays(new Date(), 14)));
  const [nights, setNights] = useState(3);
  const [travellers, setTravellers] = useState(2);
  const [style, setStyle] = useState<BudgetStyle>('mid');
  const [interests, setInterests] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const allInterests = useTravelInterests();
  const create = useCreateTrip();
  const startDate = parse(start);
  const tooEarly = startDate !== null && startDate < addDays(new Date(), -1);
  const canCreate = !!place && !!startDate && !tooEarly && !create.isPending;

  const search = async () => {
    if (query.trim().length < 2) return;
    setSearching(true);
    setSearchError(null);
    try {
      setResults(await searchPlaces(query.trim()));
    } catch (e) {
      setSearchError(errorMessage(e));
    } finally {
      setSearching(false);
    }
  };

  const submit = () => {
    if (!place || !startDate) return;
    create.mutate(
      {
        destination: place.name, country_code: place.country_code ?? null, latitude: place.latitude,
        longitude: place.longitude, timezone: place.timezone, start_date: iso(startDate),
        end_date: iso(addDays(startDate, nights)), travellers, budget_style: style, interests, notes: notes.trim(),
      },
      { onSuccess: (trip) => router.replace(`/trip/${trip.id}`) },
    );
  };

  return (
    <Screen width="form" title="Plan a trip" back>
      <SectionTitle>Where to?</SectionTitle>
      {place ? (
        <Card>
          <Row last>
            <Ionicons name="location-outline" size={20} color={GREEN} />
            <Text style={[text.strong, { flex: 1 }]}>{place.name}</Text>
            <Pressable accessibilityRole="button" onPress={() => setPlace(null)} hitSlop={8}>
              <Text style={styles.link}>Change</Text>
            </Pressable>
          </Row>
        </Card>
      ) : (
        <Card style={{ padding: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={query} onChangeText={setQuery} onSubmitEditing={search} returnKeyType="search"
              placeholder="City or region" placeholderTextColor={colors.muted} style={[styles.input, { flex: 1 }]}
              accessibilityLabel="Destination" autoCorrect={false} />
            <View style={{ width: 96 }}>
              <Button label="Search" color={GREEN} disabled={searching || query.trim().length < 2} onPress={search} />
            </View>
          </View>
          {searching && <ActivityIndicator color={GREEN} />}
          {searchError && <Text style={styles.error}>{searchError}</Text>}
          {results.map((r) => (
            <Pressable key={`${r.latitude},${r.longitude}`} accessibilityRole="button" onPress={() => { setPlace(r); setResults([]); }}
              style={styles.result}>
              <Ionicons name="location-outline" size={18} color={colors.muted} />
              <Text style={[text.body, { flex: 1 }]}>{r.name}</Text>
            </Pressable>
          ))}
        </Card>
      )}

      <SectionTitle>When</SectionTitle>
      <Card style={{ padding: 14, gap: 12 }}>
        <View style={styles.wrap}>
          {quickStarts().map((q) => <Chip key={q.label} label={q.label} active={start === iso(q.date)} onPress={() => setStart(iso(q.date))} />)}
        </View>
        <View style={styles.between}>
          <Text style={text.strong}>Start date</Text>
          <TextInput value={start} onChangeText={setStart} placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted}
            style={[styles.input, { width: 140, textAlign: 'center' }]} accessibilityLabel="Start date, year-month-day"
            keyboardType="numbers-and-punctuation" maxLength={10} />
        </View>
        {!startDate && <Text style={styles.error}>Use the format YYYY-MM-DD, for example {iso(addDays(new Date(), 14))}.</Text>}
        {tooEarly && <Text style={styles.error}>That date has passed.</Text>}
        <Stepper label="Nights" value={nights} min={0} max={29} onChange={setNights} />
        {startDate && <Text style={text.muted}>Home on {addDays(startDate, nights).toDateString()}</Text>}
        <Stepper label="Travellers" value={travellers} min={1} max={12} onChange={setTravellers} />
      </Card>

      <SectionTitle>Style and interests</SectionTitle>
      <Card style={{ padding: 14, gap: 12 }}>
        <View style={styles.segment}>
          {STYLES.map((s) => (
            <Pressable key={s.key} accessibilityRole="button" accessibilityState={{ selected: style === s.key }}
              onPress={() => setStyle(s.key)} style={[styles.segmentItem, style === s.key && styles.segmentActive]}>
              <Text style={[styles.segmentText, style === s.key && { color: colors.fg }]}>{s.label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.wrap}>
          {(allInterests.data ?? []).map((i) => (
            <Chip key={i.key} label={i.label} active={interests.includes(i.key)}
              onPress={() => setInterests((cur) => (cur.includes(i.key) ? cur.filter((x) => x !== i.key) : [...cur, i.key]))} />
          ))}
        </View>
        <TextInput value={notes} onChangeText={setNotes} placeholder="Anything else? e.g. vegetarian, slow mornings"
          placeholderTextColor={colors.muted} style={[styles.input, { minHeight: 70, textAlignVertical: 'top', paddingTop: 10 }]}
          multiline maxLength={500} accessibilityLabel="Notes for the plan" />
      </Card>

      {create.isError && <Text style={styles.error}>{errorMessage(create.error)}</Text>}
      <Button label={create.isPending ? 'Planning…' : 'Plan this trip'} icon="airplane-outline" color={GREEN}
        disabled={!canCreate} onPress={submit} />
      <Text style={[text.muted, { textAlign: 'center' }]}>
        Personal AI Agent drafts a plan and a budget estimate. Nothing is booked.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: 99, justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.fg },
  input: { minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, fontSize: 15, color: colors.fg, backgroundColor: colors.bg },
  result: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  link: { color: colors.accentDark, fontWeight: '600', fontSize: 14 },
  error: { color: colors.danger, fontSize: 13 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepBtn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  stepValue: { width: 36, textAlign: 'center', fontSize: 17, fontWeight: '700', color: colors.fg, fontVariant: ['tabular-nums'] },
  segment: { flexDirection: 'row', backgroundColor: colors.lineSoft, borderRadius: 12, padding: 4 },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: colors.surface },
  segmentText: { fontSize: 14, fontWeight: '600', color: colors.muted },
});
