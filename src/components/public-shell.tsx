import { Link, router, type Href } from 'expo-router';
import Head from 'expo-router/head';
import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Backdrop } from '@/components/backdrop';
import { Logo } from '@/components/web-shell';
import { useAuth } from '@/core/auth-store';
import { useResponsive } from '@/core/responsive';
import { colors, radius } from '@/core/theme';

export const SITE_NAME = 'Personal AI Agent';
const PAGES: { label: string; href: Href }[] = [
  { label: 'About', href: '/about' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Contact', href: '/contact' },
];

function Cta({ label, primary, onPress }: { label: string; primary?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.cta, primary ? styles.ctaPrimary : styles.ctaSecondary, hovered && { opacity: 0.88 }]}>
      <Text style={[styles.ctaText, primary && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function PublicNav() {
  const signedIn = useAuth((s) => s.status === 'signedIn');
  const { wide, width } = useResponsive();
  // Phones: the mark only, so both buttons fit without the page scrolling sideways.
  const narrow = width < 480;
  return (
    <View style={styles.nav} accessibilityRole="header">
      <View style={[styles.inner, styles.navRow, narrow && { gap: 8 }]}>
        <Link href="/" accessibilityLabel={`${SITE_NAME} home`}><Logo compact={narrow} /></Link>
        {wide && (
          <View style={styles.navLinks}>
            {PAGES.map((p) => <Link key={p.label} href={p.href} style={styles.navLink}>{p.label}</Link>)}
          </View>
        )}
        <View style={{ flex: 1 }} />
        {signedIn ? (
          <Cta label="Open the app" primary onPress={() => router.push('/dashboard')} />
        ) : (
          <>
            <Cta label="Sign in" onPress={() => router.push('/login')} />
            <Cta label="Get started" primary onPress={() => router.push({ pathname: '/login', params: { mode: 'register' } })} />
          </>
        )}
      </View>
    </View>
  );
}

export function PublicFooter() {
  return (
    <View style={styles.footer} accessibilityRole="contentinfo">
      <View style={[styles.inner, styles.footerInner]}>
        <Text style={styles.footerText}>© {new Date().getFullYear()} {SITE_NAME}</Text>
        <View style={styles.footerLinks}>
          {PAGES.map((p) => <Link key={p.label} href={p.href} style={styles.footerLink}>{p.label}</Link>)}
        </View>
      </View>
    </View>
  );
}

/** A public, signed-out-friendly web page: nav, a readable column, and the footer. */
export function PublicPage({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.pageBase }}>
      <Backdrop />
      {Platform.OS === 'web' && (
        <Head>
          <title>{`${title} · ${SITE_NAME}`}</title>
          <meta name="description" content={description} />
          <meta property="og:title" content={`${title} · ${SITE_NAME}`} />
          <meta property="og:description" content={description} />
        </Head>
      )}
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <PublicNav />
        <View style={[styles.inner, styles.article]}>
          <View style={styles.paper}>{children}</View>
        </View>
        <View style={{ flex: 1 }} />
        <PublicFooter />
      </ScrollView>
    </View>
  );
}

// ---------- text for long pages ----------

export const H1 = ({ children }: { children: ReactNode }) => <Text style={styles.h1} accessibilityRole="header">{children}</Text>;
export const H2 = ({ children }: { children: ReactNode }) => <Text style={styles.h2} accessibilityRole="header">{children}</Text>;
export const P = ({ children }: { children: ReactNode }) => <Text style={styles.p}>{children}</Text>;
export const Small = ({ children }: { children: ReactNode }) => <Text style={styles.small}>{children}</Text>;

export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <View style={{ gap: 6 }}>
      {items.map((item, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
          <Text style={styles.p}>•</Text>
          <Text style={[styles.p, { flex: 1 }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return <View style={styles.notice}><Text style={styles.noticeText}>{children}</Text></View>;
}

const styles = StyleSheet.create({
  inner: { width: '100%', maxWidth: 1160, alignSelf: 'center', paddingHorizontal: 24 },
  nav: { backgroundColor: 'rgba(255,255,255,0.7)', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.9)' },
  navRow: { height: 68, flexDirection: 'row', alignItems: 'center', gap: 10 },
  navLinks: { flexDirection: 'row', gap: 4, marginLeft: 24 },
  navLink: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, fontSize: 14, fontWeight: '500', color: colors.body },
  cta: { minHeight: 42, paddingHorizontal: 18, borderRadius: radius.pill, justifyContent: 'center', alignItems: 'center' },
  ctaPrimary: { backgroundColor: colors.accent },
  ctaSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  ctaText: { fontSize: 14, fontWeight: '700', color: colors.fg },
  article: { paddingVertical: 40 },
  paper: { width: '100%', maxWidth: 760, alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.82)', borderRadius: radius.xl, padding: 32, gap: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  h1: { fontSize: 33, fontWeight: '600', color: colors.fg, letterSpacing: -1, marginBottom: 4 },
  h2: { fontSize: 20, fontWeight: '600', color: colors.fg, marginTop: 14 },
  p: { fontSize: 15, lineHeight: 24, color: colors.body },
  small: { fontSize: 13, color: colors.muted },
  notice: { backgroundColor: colors.warnSoft, borderRadius: radius.md, padding: 14 },
  noticeText: { fontSize: 13, lineHeight: 20, color: colors.warn },
  footer: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.9)', backgroundColor: 'rgba(255,255,255,0.7)' },
  footerInner: { paddingVertical: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  footerText: { fontSize: 13, color: colors.muted },
  footerLinks: { flexDirection: 'row', gap: 18, flexWrap: 'wrap' },
  footerLink: { fontSize: 13, color: colors.body },
});
