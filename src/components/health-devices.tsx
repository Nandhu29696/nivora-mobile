import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Pill, text } from '@/components/ui';
import type { HealthProfile, Vitals } from '@/core/health';
import { formatAgo } from '@/core/queries';
import { colors, radius } from '@/core/theme';

/** Heart rate and blood oxygen from a watch, and the devices that sent data. */

const RED = '#b3261e';
const RED_SOFT = '#fbe3e1';
const KIND_LABEL: Record<string, string> = {
  steps: 'steps', sleep: 'sleep', exercise: 'workouts', water: 'water', weight: 'weight',
  heart_rate: 'heart rate', oxygen: 'blood oxygen',
};

function Figure({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <View style={styles.figure}>
      <Text style={styles.figureValue}>{value}<Text style={styles.figureUnit}>{unit ? ` ${unit}` : ''}</Text></Text>
      <Text style={text.muted}>{label}</Text>
    </View>
  );
}

/** Today's heart rate and blood oxygen, with a 7-day bar of average and resting rate. */
export function VitalsCard({ vitals }: { vitals: Vitals }) {
  const hr = vitals.heart_rate;
  if (!hr && vitals.oxygen == null) return null;
  const top = Math.max(...vitals.heart_week.map((d) => d.max ?? d.avg), 100);
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View style={[styles.icon, { backgroundColor: RED_SOFT }]}><Ionicons name="pulse-outline" size={18} color={RED} /></View>
        <Text style={[styles.title, { flex: 1 }]}>Heart and oxygen</Text>
        <Pill label="From your watch" color={colors.body} bg={colors.chip} />
      </View>
      <View style={styles.figures}>
        {hr && <Figure value={String(Math.round(hr.avg))} unit="bpm" label="Average heart rate" />}
        {hr?.resting != null && <Figure value={String(Math.round(hr.resting))} unit="bpm" label="Resting" />}
        {hr?.min != null && hr.max != null && <Figure value={`${Math.round(hr.min)}–${Math.round(hr.max)}`} unit="bpm" label="Lowest – highest" />}
        {vitals.oxygen != null && <Figure value={String(vitals.oxygen)} unit="%" label="Blood oxygen" />}
      </View>
      {vitals.heart_week.length > 1 && (
        <View style={{ gap: 6 }}>
          <View style={styles.bars}>
            {vitals.heart_week.map((d) => (
              <View key={d.day} style={styles.barCol} accessibilityLabel={`${d.day}: average ${Math.round(d.avg)} bpm`}>
                <View style={[styles.bar, { height: `${(d.avg / top) * 100}%`, backgroundColor: RED_SOFT }]}>
                  {d.resting != null && <View style={[styles.restBar, { height: `${(d.resting / d.avg) * 100}%` }]} />}
                </View>
                <Text style={styles.barLabel}>{new Date(`${d.day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'narrow' })}</Text>
              </View>
            ))}
          </View>
          <Text style={text.muted}>Last {vitals.heart_week.length} days · light: average · dark: resting</Text>
        </View>
      )}
      <Text style={text.muted}>For your own tracking, not medical advice. If a reading worries you, talk to a doctor.</Text>
    </Card>
  );
}

type Guide = { brand: string; steps: string };
const ANDROID_GUIDE: Guide[] = [
  { brand: 'Samsung Galaxy Watch', steps: 'Samsung Health → Settings → Health Connect → allow all.' },
  { brand: 'Pixel Watch / Fitbit', steps: 'Fitbit app → your profile → Health Connect → turn on.' },
  { brand: 'Garmin', steps: 'Garmin Connect → More → Settings → Connected apps → Health Connect.' },
  { brand: 'Amazfit', steps: 'Zepp app → Profile → Add accounts → Health Connect.' },
  { brand: 'Xiaomi / Redmi / Mi Band', steps: 'Mi Fitness → Profile → Health Connect (or Zepp Life → Add accounts).' },
  { brand: 'Noise, boAt, Fire-Boltt, Oura, WHOOP, Polar…', steps: 'In the watch’s own app, look for “Health Connect” and turn it on.' },
];
const IOS_GUIDE: Guide[] = [
  { brand: 'Apple Watch', steps: 'Nothing to do: it writes to Apple Health on its own.' },
  { brand: 'Garmin, Oura, WHOOP, Polar, Withings…', steps: 'In the watch’s app, find “Apple Health” and allow it to write heart rate, sleep and steps.' },
];

function GuideList({ title, items }: { title: string; items: Guide[] }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.small}>{title}</Text>
      {items.map((g) => (
        <View key={g.brand} style={styles.guideRow}>
          <Ionicons name="watch-outline" size={16} color={colors.body} style={{ marginTop: 2 }} />
          <Text style={[text.body, { flex: 1 }]}><Text style={text.strong}>{g.brand}: </Text>{g.steps}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * Watches don't connect to Personal AI Agent directly: they write to Health Connect (Android)
 * or Apple Health (iPhone), and the phone app reads from there. This card shows what came in
 * and how to connect a watch. `sync` is the phone's sync controls (phone app only).
 */
export function DevicesCard({ profile, sync }: { profile: HealthProfile; sync?: ReactNode }) {
  const [guide, setGuide] = useState(!profile.devices.length);
  const web = Platform.OS === 'web';
  const app = profile.sync_source === 'healthkit' ? 'Apple Health' : profile.sync_source === 'health_connect' ? 'Health Connect' : null;
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}><Ionicons name="watch-outline" size={18} color={colors.accentDark} /></View>
        <Text style={[styles.title, { flex: 1 }]}>Devices and watches</Text>
        {app && <Pill label={`Via ${app}`} />}
      </View>

      {profile.devices.length ? (
        <View style={{ gap: 8 }}>
          {profile.devices.map((d) => (
            <View key={d.name} style={styles.device}>
              <Ionicons name={/^(iPhone|Google Fit|Health Connect)$/i.test(d.name) ? 'phone-portrait-outline' : 'watch-outline'}
                size={18} color={colors.body} />
              <View style={{ flex: 1 }}>
                <Text style={text.strong}>{d.name}</Text>
                <Text style={text.muted}>{d.kinds.map((k) => KIND_LABEL[k] ?? k).join(', ')} · {formatAgo(d.last_seen)}</Text>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <Text style={text.body}>
          {app ? `No watch data yet. Once your watch shares with ${app}, it appears here.`
            : 'No watch connected yet. Connect from the Personal AI Agent app on your phone.'}
        </Text>
      )}

      {web && (
        <View style={styles.note}>
          <Ionicons name="phone-portrait-outline" size={16} color={colors.accentDark} />
          <Text style={[text.body, { flex: 1 }]}>
            Watches connect through your phone. Open the Personal AI Agent app on your phone → Health → Devices and watches → Connect.
            {profile.last_synced_at ? ` Last sync ${formatAgo(profile.last_synced_at)}.` : ''}
          </Text>
        </View>
      )}
      {sync}

      <Pressable accessibilityRole="button" accessibilityState={{ expanded: guide }} onPress={() => setGuide(!guide)} style={styles.toggle}>
        <Text style={styles.link}>How to connect a watch</Text>
        <Ionicons name={guide ? 'chevron-up' : 'chevron-down'} size={16} color={colors.accentDark} />
      </Pressable>
      {guide && (
        <View style={{ gap: 12 }}>
          {(web || Platform.OS === 'android') && <GuideList title="Android phone (Health Connect)" items={ANDROID_GUIDE} />}
          {(web || Platform.OS === 'ios') && <GuideList title="iPhone (Apple Health)" items={IOS_GUIDE} />}
          <Text style={text.muted}>
            Then tap Connect here and allow heart rate and blood oxygen. Data is read only and synced when you open the Health page.
          </Text>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '600', color: colors.fg },
  figures: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  figure: { flexGrow: 1, flexBasis: '40%', padding: 10, borderRadius: radius.sm, backgroundColor: colors.bg },
  figureValue: { fontSize: 22, fontWeight: '600', color: colors.fg },
  figureUnit: { fontSize: 13, fontWeight: '500', color: colors.muted },
  bars: { height: 90, flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  barCol: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center', gap: 4 },
  bar: { width: '70%', borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden' },
  restBar: { width: '100%', backgroundColor: RED, opacity: 0.75 },
  barLabel: { fontSize: 11, color: colors.muted },
  device: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: radius.sm, backgroundColor: colors.bg },
  note: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', padding: 10, borderRadius: radius.sm, backgroundColor: colors.accentSoft },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
  link: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  small: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  guideRow: { flexDirection: 'row', gap: 8 },
});
