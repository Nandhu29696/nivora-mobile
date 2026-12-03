import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useToasts, type ToastTone } from '@/core/toast';
import { colors, radius, shadow, type IconName } from '@/core/theme';

const TONE: Record<ToastTone, { icon: IconName; color: string; bg: string }> = {
  success: { icon: 'checkmark-circle', color: colors.accent, bg: colors.accentSoft },
  error: { icon: 'alert-circle', color: colors.danger, bg: colors.dangerSoft },
  info: { icon: 'information-circle', color: '#2a5a80', bg: '#dde9f3' },
};

/** Action messages in the bottom-right corner of the website. Screen readers hear them too. */
export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  const dismiss = useToasts((s) => s.dismiss);
  if (Platform.OS !== 'web' || !toasts.length) return null;
  return (
    <View style={styles.stack} pointerEvents="box-none" accessibilityLiveRegion="polite">
      {toasts.map((t) => {
        const tone = TONE[t.tone];
        return (
          <View key={t.id} style={styles.toast} accessibilityRole={t.tone === 'error' ? 'alert' : 'text'}>
            <View style={[styles.icon, { backgroundColor: tone.bg }]}>
              <Ionicons name={tone.icon} size={18} color={tone.color} />
            </View>
            <Text style={styles.text}>{t.message}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={() => dismiss(t.id)} hitSlop={8}
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.close, hovered && { backgroundColor: colors.chip }]}>
              <Ionicons name="close" size={16} color={colors.muted} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { position: 'fixed' as 'absolute', right: 24, bottom: 24, gap: 10, zIndex: 1000, maxWidth: 400, width: '100%', alignItems: 'flex-end' },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: 12, paddingRight: 10,
    borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, ...shadow.panel,
    shadowOpacity: 0.16, maxWidth: '100%',
  },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  text: { flexShrink: 1, fontSize: 14, fontWeight: '500', color: colors.fg, lineHeight: 20 },
  close: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
