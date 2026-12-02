import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useResponsive } from '@/core/responsive';
import { colors, type IconName } from '@/core/theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'dashboard', title: 'Home', icon: 'grid-outline' },
  { name: 'tasks', title: 'Tasks', icon: 'checkbox-outline' },
  { name: 'email', title: 'Email', icon: 'mail-outline' },
  { name: 'news', title: 'News', icon: 'newspaper-outline' },
  { name: 'travel', title: 'Travel', icon: 'airplane-outline' },
];

export default function TabsLayout() {
  const { web } = useResponsive();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        // The website navigates with its top bar, so the app tab bar is hidden on the web.
        sceneStyle: { backgroundColor: colors.pageBase },
        // Phones: a floating, rounded bar that sits just above the bottom edge.
        tabBarStyle: web ? { display: 'none' } : {
          backgroundColor: 'rgba(255,255,255,0.96)', borderTopWidth: 0, height: 64 + insets.bottom, paddingTop: 8,
          marginHorizontal: 12, marginBottom: 10, borderRadius: 28, paddingBottom: Math.max(insets.bottom, 8),
          shadowColor: '#3b4763', shadowOpacity: 0.14, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 10,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={tab.icon} size={size} color={(color ?? colors.muted) as string} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
