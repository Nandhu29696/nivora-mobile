import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useChatPanel } from '@/core/chat';
import { colors } from '@/core/theme';

// Phone screens with the floating tab bar: the button sits above it.
const TAB_ROUTES = ['/dashboard', '/tasks', '/email', '/news', '/travel'];

/**
 * The round assistant button in the bottom-right corner of every signed-in page. On the
 * website it opens and closes the chat widget; on phones it opens the Assistant screen.
 */
export function AssistantLauncher() {
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const { open, ask, close } = useChatPanel();
  const web = Platform.OS === 'web';
  if (path === '/assistant') return null;

  const bottom = web ? 20 : insets.bottom + (TAB_ROUTES.includes(path) ? 92 : 20);
  const onPress = () => {
    if (!web) router.push('/assistant');
    else if (open) close();
    else ask();
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={open && web ? 'Close the assistant' : 'Open the assistant'}
      onPress={onPress}
      style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => [
        styles.fab, { bottom }, web && styles.fixed, (hovered || pressed) && { transform: [{ scale: 1.06 }] }]}>
      <Ionicons name={open && web ? 'chevron-down' : 'sparkles'} size={24} color="#fff" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute', right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    shadowColor: '#0b6458', shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  // Website: stays in the corner while the page scrolls.
  fixed: { position: 'fixed' as 'absolute' },
});
