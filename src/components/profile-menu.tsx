import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Image, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth, type User } from '@/core/auth-store';
import { isAdmin } from '@/core/queries';
import { colors, type IconName } from '@/core/theme';

export function initials(user: Pick<User, 'display_name' | 'email'> | null): string {
  const source = (user?.display_name || user?.email || '?').trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 && user?.display_name ? parts[1][0] : '')).toUpperCase();
}

export function Avatar({ user, size = 40 }: { user: User | null; size?: number }) {
  const style = { width: size, height: size, borderRadius: size / 2 };
  if (user?.avatar_url) {
    return <Image source={{ uri: user.avatar_url }} style={[style, styles.avatarImage]} accessibilityIgnoresInvertColors />;
  }
  return (
    <View style={[style, styles.avatar]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.4 }]}>{initials(user)}</Text>
    </View>
  );
}

type Item = { label: string; icon: IconName; href?: Href; danger?: boolean; onPress?: () => void };

/** The avatar shown at the top right of every screen; opens the account menu. */
export function ProfileButton({ size = 40 }: { size?: number }) {
  const user = useAuth((s) => s.user);
  const signOut = useAuth((s) => s.signOut);
  const [open, setOpen] = useState(false);
  const web = Platform.OS === 'web';

  const items: Item[] = [
    { label: 'Profile', icon: 'person-circle-outline', href: '/profile' },
    { label: 'Settings', icon: 'settings-outline', href: '/settings' },
    ...(isAdmin(user) ? [{ label: 'Admin', icon: 'shield-checkmark-outline', href: '/admin' } as Item] : []),
    { label: 'Sign out', icon: 'log-out-outline', danger: true, onPress: () => signOut() },
  ];
  const choose = (item: Item) => {
    setOpen(false);
    if (item.href) router.push(item.href);
    item.onPress?.();
  };

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Account menu" onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}>
        <Avatar user={user} size={size} />
      </Pressable>
      <Modal visible={open} transparent animationType={web ? 'fade' : 'slide'} onRequestClose={() => setOpen(false)}>
        <Pressable style={[styles.backdrop, web && styles.backdropWeb]} onPress={() => setOpen(false)}
          accessibilityLabel="Close menu">
          <Pressable style={[styles.sheet, web ? styles.popover : styles.bottomSheet]} onPress={() => {}}>
            <View style={styles.who}>
              <Avatar user={user} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{user?.display_name ?? 'You'}</Text>
                <Text style={styles.email} numberOfLines={1}>{user?.email}</Text>
                {isAdmin(user) && <Text style={styles.badge}>Admin</Text>}
              </View>
            </View>
            {items.map((item) => (
              <Pressable key={item.label} accessibilityRole="menuitem" onPress={() => choose(item)}
                style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.lineSoft }]}>
                <Ionicons name={item.icon} size={20} color={item.danger ? colors.danger : colors.fg} />
                <Text style={[styles.itemText, item.danger && { color: colors.danger }]}>{item.label}</Text>
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: 999 },
  avatar: { backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  avatarImage: { backgroundColor: colors.lineSoft },
  avatarText: { color: '#fff', fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 25, 22, 0.35)', justifyContent: 'flex-end' },
  backdropWeb: { backgroundColor: 'rgba(15, 25, 22, 0.08)', justifyContent: 'flex-start', alignItems: 'flex-end' },
  sheet: { backgroundColor: colors.surface, paddingVertical: 8 },
  bottomSheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 28 },
  popover: {
    marginTop: 64, marginRight: 16, width: 280, borderRadius: 14, borderWidth: 1, borderColor: colors.line,
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 24, shadowOffset: { width: 0, height: 8 },
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.lineSoft, marginBottom: 4 },
  name: { fontSize: 15, fontWeight: '700', color: colors.fg },
  email: { fontSize: 13, color: colors.muted },
  badge: { alignSelf: 'flex-start', marginTop: 4, fontSize: 12, fontWeight: '700', color: colors.accentDark, backgroundColor: colors.accentSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 48 },
  itemText: { fontSize: 15, fontWeight: '600', color: colors.fg },
});
