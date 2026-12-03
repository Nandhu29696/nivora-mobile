import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';

import { Button, Card, IconButton, Row, Screen, SectionTitle, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import { litres, minutesText, useHealthReport, type HealthReport } from '@/core/health';
import { useResponsive } from '@/core/responsive';
import { AGENTS, colors, radius } from '@/core/theme';

const ROSE = AGENTS.health.color;

function fmtDay(iso: string, opts: Intl.DateTimeFormatOptions) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString([], opts);
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card style={styles.stat}>
      <Text style={text.muted}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statSub}>{sub}</Text>
    </Card>
  );
}

function Report({ r }: { r: HealthReport }) {
  const a = r.averages;
  const steps = a.steps != null;
  return (
    <View style={{ gap: 18 }}>
      <View style={styles.stats}>
        <Stat label="Water a day" value={a.water_ml != null ? litres(a.water_ml) : '–'} sub={`Goal met ${r.goal_days.water} of 7 days`} />
        <Stat label="Sleep a night" value={minutesText(a.sleep_min)} sub={`Goal met ${r.goal_days.sleep} nights`} />
        <Stat label="Exercise a day" value={`${a.exercise_min ?? 0} min`} sub={`Goal met ${r.goal_days.exercise} of 7 days`} />
        {steps && <Stat label="Steps a day" value={(a.steps ?? 0).toLocaleString()} sub={`Goal met ${r.goal_days.steps} of 7 days`} />}
        {r.doses.total > 0 && <Stat label="Medicines" value={`${r.doses.taken} of ${r.doses.total}`} sub="doses marked taken" />}
      </View>

      <SectionTitle>The week in short</SectionTitle>
      <Card style={{ padding: 18, gap: 8 }}>
        {r.highlights.map((h) => (
          <View key={h} style={{ flexDirection: 'row', gap: 10 }}>
            <Ionicons name="ellipse" size={7} color={ROSE} style={{ marginTop: 8 }} />
            <Text style={[text.body, { flex: 1 }]}>{h}</Text>
          </View>
        ))}
      </Card>

      <SectionTitle>Day by day</SectionTitle>
      <Card>
        <Row>
          <Text style={[styles.cell, styles.dayCell, styles.head]}>Day</Text>
          <Text style={[styles.cell, styles.head]}>Water</Text>
          <Text style={[styles.cell, styles.head]}>Sleep</Text>
          <Text style={[styles.cell, styles.head]}>Exercise</Text>
          {steps && <Text style={[styles.cell, styles.head]}>Steps</Text>}
        </Row>
        {r.days.map((d, i) => (
          <Row key={d.date} last={i === r.days.length - 1}>
            <Text style={[styles.cell, styles.dayCell, text.strong]}>{fmtDay(d.date, { weekday: 'short', day: 'numeric' })}</Text>
            <Text style={[styles.cell, d.water_ml >= r.goals.water_ml && styles.hit]}>{d.water_ml ? litres(d.water_ml) : '–'}</Text>
            <Text style={[styles.cell, (d.sleep_min ?? 0) >= r.goals.sleep_min && styles.hit]}>{minutesText(d.sleep_min)}</Text>
            <Text style={[styles.cell, d.exercise_min >= Math.max(1, r.goals.exercise_min) && styles.hit]}>
              {d.exercise_min ? `${Math.round(d.exercise_min)} min` : '–'}
            </Text>
            {steps && <Text style={[styles.cell, d.steps >= r.goals.steps && styles.hit]}>{d.steps ? Math.round(d.steps).toLocaleString() : '–'}</Text>}
          </Row>
        ))}
      </Card>
      <Text style={text.muted}>Green: goal met. {r.disclaimer}</Text>
    </View>
  );
}

export default function HealthReportScreen() {
  const { wide } = useResponsive();
  const [back, setBack] = useState(0);
  const report = useHealthReport(back);
  const r = report.data;
  const range = r ? `${fmtDay(r.start, { day: 'numeric', month: 'short' })} – ${fmtDay(r.end, { day: 'numeric', month: 'short', year: 'numeric' })}` : '';
  return (
    <Screen width={wide ? 'content' : 'form'} back title="Weekly report" subtitle="Health Agent"
      right={Platform.OS === 'web' ? <Button label="Print" icon="print-outline" variant="secondary" onPress={() => window.print()} /> : undefined}>
      <View style={styles.weekBar}>
        <IconButton icon="chevron-back" label="Earlier week" onPress={() => setBack(Math.min(12, back + 1))} />
        <Text style={[styles.range, { flex: 1 }]}>{range || ' '}</Text>
        <IconButton icon="chevron-forward" label="Later week" onPress={() => setBack(Math.max(0, back - 1))} />
      </View>
      {r ? <Report r={r} /> : report.isError
        ? <Text style={{ color: colors.danger }}>{errorMessage(report.error)}</Text>
        : <ActivityIndicator color={colors.accent} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  weekBar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16, padding: 6, borderRadius: radius.lg, backgroundColor: colors.surface },
  range: { fontSize: 16, fontWeight: '700', color: colors.fg, textAlign: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  stat: { flexGrow: 1, flexBasis: 150, padding: 16, gap: 4 },
  statValue: { fontSize: 22, fontWeight: '700', color: colors.fg, letterSpacing: -0.4 },
  statSub: { fontSize: 13, color: colors.body },
  cell: { flex: 1, fontSize: 14, color: colors.body },
  dayCell: { flex: 1.2 },
  head: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  hit: { color: colors.accentDark, fontWeight: '700' },
});
