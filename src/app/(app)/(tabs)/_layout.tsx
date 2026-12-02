import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { useResponsive } from '@/core/responsive';
import { colors, type IconName } from '@/core/theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'today', title: 'Today', icon: 'sunny-outline' },
  { name: 'tasks', title: 'Tasks', icon: 'checkbox-outline' },
  { name: 'email', title: 'Email', icon: 'mail-outline' },
  { name: 'news', title: 'News', icon: 'newspaper-outline' },
  { name: 'travel', title: 'Travel', icon: 'airplane-outline' },
];

export default function TabsLayout() {
  const { wide } = useResponsive();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        // Wide web windows navigate with the top bar, so the tab bar is hidden there.
        sceneStyle: { backgroundColor: colors.pageBase },
        tabBarStyle: wide ? { display: 'none' } : {
          backgroundColor: 'rgba(255,255,255,0.92)', borderTopWidth: 0, height: 68, paddingTop: 8,
          shadowColor: '#3b4763', shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: -4 }, elevation: 8,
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
