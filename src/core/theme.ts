import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { Href } from 'expo-router';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export const colors = {
  bg: '#f5f7f6',
  surface: '#ffffff',
  line: '#d5dedb',
  lineSoft: '#e4eae8',
  fg: '#15201d',
  body: '#3f4d48',
  muted: '#56645f',
  accent: '#0e7a6c',
  accentDark: '#0b6458',
  accentSoft: '#d6efea',
  danger: '#a63d27',
  dangerSoft: '#f7ddd6',
  warn: '#7a5400',
  warnSoft: '#f6ebcf',
} as const;

export const fonts = {
  // System fonts for now; swap for Sora / IBM Plex Sans with expo-font when branding lands.
  display: undefined,
  body: undefined,
} as const;

export type AgentKey = 'task' | 'notification' | 'weather' | 'email' | 'news' | 'travel';

export type AgentMeta = {
  title: string;
  short: string;
  icon: IconName;
  color: string;
  soft: string;
  href: Href;
};

export const AGENTS: Record<AgentKey, AgentMeta> = {
  task: { title: 'Task Agent', short: 'Tasks', icon: 'checkbox-outline', color: '#0b6458', soft: '#d6efea', href: '/tasks' },
  notification: { title: 'Notification Agent', short: 'Alerts', icon: 'notifications-outline', color: '#7a5400', soft: '#f6ebcf', href: '/alerts' },
  weather: { title: 'Weather Agent', short: 'Weather', icon: 'rainy-outline', color: '#2a5a80', soft: '#dde9f3', href: '/weather' },
  email: { title: 'Email Agent', short: 'Email', icon: 'mail-outline', color: '#5d4291', soft: '#ebe4f5', href: '/email' },
  news: { title: 'News Agent', short: 'News', icon: 'newspaper-outline', color: '#84402a', soft: '#f5e3dc', href: '/news' },
  travel: { title: 'Travel Agent', short: 'Travel', icon: 'airplane-outline', color: '#3f6a20', soft: '#e2eed8', href: '/travel' },
};

export const AGENT_ORDER: AgentKey[] = ['task', 'notification', 'weather', 'email', 'news', 'travel'];
