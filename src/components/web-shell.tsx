import { Ionicons } from '@expo/vector-icons';
import { Link, router, usePathname, type Href } from 'expo-router';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AssistantBar } from '@/components/assistant-bar';
import { Backdrop } from '@/components/backdrop';
import { ProfileButton } from '@/components/profile-menu';
import { colors, radius, shadow } from '@/core/theme';

/** True inside the web top bar layout: screens then skip their own avatar button. */
export const TopNavContext = createContext(false);
export const useInTopNav = () => useContext(TopNavContext);

const LINKS: { label: string; href: Href; match: string }[] = [
  { label: 'Home', href: '/today', match: '/today' },
  { label: 'Tasks', href: '/tasks', match: '/tasks' },
  { label: 'Email', href: '/email', match: '/email' },
  { label: 'News', href: '/news', match: '/news' },
  { label: 'Travel', href: '/travel', match: '/travel' },
  { label: 'Weather', href: '/weather', match: '/weather' },
  { label: 'Agents', href: '/dashboard', match: '/dashboard' },
];

export function Logo({ light, compact }: { light?: boolean; compact?: boolean }) {
  return (
    <View style={styles.brand}>
      <View style={[styles.logo, light && { backgroundColor: '#fff' }]}>
        <Text style={[styles.logoLetter, light && { color: colors.accent }]}>P</Text>
      </View>
      {!compact && <Text style={[styles.brandText, light && { color: '#fff' }]}>Personal AI Agent</Text>}
    </View>
  );
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={styles.clock} accessibilityLabel={now.toLocaleString()}>
      <Text style={styles.date}>{now.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</Text>
      <Text style={styles.time}>{now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</Text>
    </View>
  );
}

function TopBar() {
  const path = usePathname();
  return (
    <View style={styles.bar} accessibilityRole="header">
      <View style={[styles.inner, styles.top]}>
        <Pressable accessibilityRole="link" accessibilityLabel="Personal AI Agent home" onPress={() => router.push('/today')}>
          <Logo compact />
        </Pressable>
        <AssistantBar />
        <View style={styles.right}>
          <Clock />
          <Pressable accessibilityRole="button" accessibilityLabel="Morning brief" onPress={() => router.push('/brief')}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.round, hovered && { transform: [{ scale: 1.05 }] }]}>
            <Ionicons name="sparkles" size={20} color={colors.fg} />
          </Pressable>
          <ProfileButton size={48} />
        </View>
      </View>
      <View style={[styles.inner, { paddingTop: 4, zIndex: 1 }]}>
        <View style={styles.tabs} accessibilityRole="tablist">
          {LINKS.map((l) => {
            const active = path === l.match || path.startsWith(`${l.match}/`);
            return (
              <Link key={l.label} href={l.href} accessibilityState={{ selected: active }}
                style={[styles.tab, active && styles.tabActive]}>
                {l.label}
              </Link>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** Web on a wide window: a website-style top bar above every signed-in page. */
export function WebShell({ children }: { children: ReactNode }) {
  return (
    <TopNavContext.Provider value>
      <View style={{ flex: 1 }}>
        <Backdrop />
        <TopBar />
        <View style={{ flex: 1 }}>{children}</View>
      </View>
    </TopNavContext.Provider>
  );
}

export function Footer() {
  return (
    <View style={styles.footer} accessibilityRole="contentinfo">
      <Text style={styles.footerText}>© {new Date().getFullYear()} Personal AI Agent</Text>
      <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
        <Link href="/privacy" style={styles.footerText}>Privacy</Link>
        <Link href="/terms" style={styles.footerText}>Terms</Link>
        <Link href="/contact" style={styles.footerText}>Contact</Link>
        <Text style={styles.footerText}>Nothing is sent, booked or paid without your OK</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingTop: 20, paddingBottom: 6, zIndex: 10 },
  inner: { width: '100%', maxWidth: 1240, alignSelf: 'center', paddingHorizontal: 32 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 18, zIndex: 30, position: 'relative' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  logoLetter: { color: '#fff', fontWeight: '800', fontSize: 20 },
  brandText: { fontSize: 17, fontWeight: '700', color: colors.fg, letterSpacing: -0.3 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 14, marginLeft: 'auto' },
  clock: { flexDirection: 'row', alignItems: 'baseline', gap: 14, marginRight: 6 },
  date: { fontSize: 18, color: colors.muted },
  time: { fontSize: 18, color: colors.fg, fontWeight: '500' },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadow.card },
  tabs: { flexDirection: 'row', alignSelf: 'flex-start', gap: 4, padding: 5, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)', marginTop: 10 },
  tab: { paddingHorizontal: 18, paddingVertical: 9, borderRadius: radius.pill, fontSize: 15, fontWeight: '500', color: colors.body },
  tabActive: { backgroundColor: colors.surface, color: colors.fg, ...shadow.card },
  footer: { marginTop: 32, paddingTop: 20, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.7)', flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 },
  footerText: { fontSize: 13, color: colors.muted },
});
