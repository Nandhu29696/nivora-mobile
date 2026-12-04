import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useResponsive } from '@/core/responsive';
import { colors, radius, shadow, type IconName } from '@/core/theme';

export type StatTone = 'default' | 'warn' | 'danger' | 'accent' | 'navy';

const TONE: Record<StatTone, { icon: string; iconBg: string; detail: string }> = {
  default: { icon: colors.accentDark, iconBg: colors.accentSoft, detail: colors.muted },
  accent: { icon: colors.accentDark, iconBg: colors.accentSoft, detail: colors.accentDark },
  warn: { icon: colors.warn, iconBg: colors.warnSoft, detail: colors.warn },
  danger: { icon: colors.danger, iconBg: colors.dangerSoft, detail: colors.danger },
  navy: { icon: '#fff', iconBg: 'rgba(255,255,255,0.16)', detail: 'rgba(255,255,255,0.8)' },
};

/** A key number: label, big value, one line of context. Two across on phones, a row on wide windows. */
export function StatTile({ label, value, detail, icon, tone = 'default', onPress }: {
  label: string;
  value: number | string | undefined | null;
  detail?: string;
  icon?: IconName;
  tone?: StatTone;
  onPress?: () => void;
}) {
  const { wide, medium } = useResponsive();
  const t = TONE[tone];
  const navy = tone === 'navy';
  const body = (
    <>
      <View style={styles.top}>
        <Text style={[styles.label, navy && { color: 'rgba(255,255,255,0.8)' }]} numberOfLines={1}>{label}</Text>
        {icon && (
          <View style={[styles.icon, { backgroundColor: t.iconBg }]}>
            <Ionicons name={icon} size={16} color={t.icon} />
          </View>
        )}
      </View>
      <Text style={[styles.value, wide && styles.valueWide, navy && { color: '#fff' }]} numberOfLines={1}>
        {value ?? '–'}
      </Text>
      {!!detail && <Text style={[styles.detail, { color: t.detail }]} numberOfLines={1}>{detail}</Text>}
    </>
  );
  const style = [styles.tile, medium ? styles.tileWide : styles.tilePhone, navy && styles.navy];
  if (!onPress) return <View style={style} accessibilityLabel={`${label}: ${value ?? 'loading'}`}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value ?? 'loading'}${detail ? `, ${detail}` : ''}`}
      onPress={onPress}
      style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => [...style, (hovered || pressed) && styles.hover]}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, gap: 2, ...shadow.card },
  tilePhone: { flexGrow: 1, flexBasis: '46%' },
  tileWide: { flexGrow: 1, flexBasis: 170, paddingVertical: 12, paddingHorizontal: 16 },
  navy: { backgroundColor: '#2a5a80' },
  hover: { transform: [{ translateY: -2 }] },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 12, color: colors.muted, flexShrink: 1 },
  icon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: 24, fontWeight: '600', color: colors.fg, letterSpacing: -0.6, marginTop: 2 },
  valueWide: { fontSize: 24 },
  detail: { fontSize: 11, fontWeight: '600' },
});
