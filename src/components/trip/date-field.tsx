import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/core/theme';

const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const toIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Phones: a day-at-a-time stepper (the quick picks above it cover the big jumps). The
 * website uses the browser's date picker instead (date-field.web.tsx). */
export function DateField({ label, value, min, onChange }: {
  label: string;
  value: string;
  min?: string;
  onChange: (value: string) => void;
}) {
  const date = parse(value);
  const shift = (days: number) => onChange(toIso(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)));
  const atMin = !!min && value <= min;
  const shown = date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: a day earlier`} disabled={atMin}
        onPress={() => shift(-1)} style={[styles.btn, atMin && { opacity: 0.4 }]}>
        <Ionicons name="chevron-back" size={20} color={colors.fg} />
      </Pressable>
      <Text style={styles.value} accessibilityLabel={`${label}: ${shown}`}>{shown}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: a day later`} onPress={() => shift(1)} style={styles.btn}>
        <Ionicons name="chevron-forward" size={20} color={colors.fg} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  btn: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  value: { minWidth: 140, textAlign: 'center', fontSize: 15, fontWeight: '600', color: colors.fg },
});
