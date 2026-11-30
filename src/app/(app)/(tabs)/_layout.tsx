import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

import { colors, type IconName } from '@/core/theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'today', title: 'Today', icon: 'sunny-outline' },
  { name: 'tasks', title: 'Tasks', icon: 'checkbox-outline' },
  { name: 'email', title: 'Email', icon: 'mail-outline' },
  { name: 'news', title: 'News', icon: 'newspaper-outline' },
  { name: 'travel', title: 'Travel', icon: 'airplane-outline' },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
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
