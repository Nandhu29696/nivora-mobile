import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AGENTS, colors, type AgentKey, type IconName } from '@/core/theme';

export function Screen({ children, title, subtitle, back, right }: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {(title || back) && (
        <View style={styles.header}>
          {back && (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.iconBtn}>
              <Ionicons name="chevron-back" size={24} color={colors.fg} />
            </Pressable>
          )}
          <View style={{ flex: 1 }}>
            {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
            {title && <Text style={[styles.title, back && { fontSize: 18 }]}>{title}</Text>}
          </View>
          {right}
        </View>
      )}
      <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Row({ children, last, onPress }: { children: ReactNode; last?: boolean; onPress?: () => void }) {
  const content = <View style={[styles.row, !last && styles.rowDivider]}>{children}</View>;
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress}>{content}</Pressable> : content;
}

export function SectionTitle({ children, tone }: { children: ReactNode; tone?: 'danger' }) {
  return <Text style={[styles.section, tone === 'danger' && { color: colors.danger }]}>{children}</Text>;
}

export function Pill({ label, color = colors.accentDark, bg = colors.accentSoft }: { label: string; color?: string; bg?: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color }]}>{label}</Text>
    </View>
  );
}

export function AgentIcon({ agent, size = 40 }: { agent: AgentKey; size?: number }) {
  const meta = AGENTS[agent];
  return (
    <View style={[styles.agentIcon, { width: size, height: size, backgroundColor: meta.soft }]}>
      <Ionicons name={meta.icon} size={size * 0.5} color={meta.color} />
    </View>
  );
}

export function Button({ label, onPress, variant = 'primary', icon, disabled, color }: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary';
  icon?: IconName;
  disabled?: boolean;
  color?: string;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary ? { backgroundColor: color ?? colors.accent } : styles.buttonSecondary,
        (pressed || disabled) && { opacity: 0.7 },
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={primary ? '#fff' : colors.fg} />}
      <Text style={[styles.buttonText, { color: primary ? '#fff' : colors.fg }]}>{label}</Text>
    </Pressable>
  );
}

export function go(href: Href) {
  return () => router.push(href);
}

export const text = StyleSheet.create({
  strong: { fontSize: 15, fontWeight: '600', color: colors.fg },
  body: { fontSize: 14, lineHeight: 20, color: colors.body },
  muted: { fontSize: 13, color: colors.muted },
  big: { fontSize: 22, fontWeight: '700', color: colors.fg },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  title: { fontSize: 24, fontWeight: '700', color: colors.fg },
  subtitle: { fontSize: 13, color: colors.muted },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -10 },
  content: { padding: 16, paddingTop: 4, gap: 14, paddingBottom: 32 },
  card: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  section: { fontSize: 12, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase', color: colors.muted, marginBottom: -6 },
  pill: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  pillText: { fontSize: 12, fontWeight: '600' },
  agentIcon: { borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  button: { minHeight: 46, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16, flex: 1 },
  buttonSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: '#c9d3d0' },
  buttonText: { fontSize: 15, fontWeight: '600' },
});
