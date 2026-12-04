import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Head from 'expo-router/head';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PublicFooter, PublicNav } from '@/components/public-shell';
import { useResponsive } from '@/core/responsive';
import { AGENT_ORDER, AGENTS, colors, type AgentKey, type IconName } from '@/core/theme';

const AGENT_COPY: Record<AgentKey, string> = {
  task: 'Tasks, deadlines and reminders, with a daily plan that knows your calendar.',
  notification: 'Alerts by push, email or WhatsApp, held during your quiet hours.',
  weather: 'Forecasts for your places and warnings before rain, wind, snow or ice.',
  email: 'Sorts and summarises Gmail and drafts replies. It never sends.',
  news: 'Your topics from trusted sources, merged and summarised with links.',
  travel: 'Trip plans, budget estimates and packing lists. It never books or pays.',
  health: 'Water, meals, sleep and exercise, plus medicine and appointment reminders. Not medical advice.',
};

const STEPS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'person-add-outline', title: 'Create your account', body: 'Email and password or Google. Connect Gmail and Calendar only if you want.' },
  { icon: 'sparkles-outline', title: 'Your agents get to work', body: 'A morning brief, smart alerts and drafts, based on what matters to you.' },
  { icon: 'shield-checkmark-outline', title: 'You approve every action', body: 'Nothing is saved, sent, booked or paid until you say yes.' },
];

function Cta({ label, primary, onPress }: { label: string; primary?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.cta, primary ? styles.ctaPrimary : styles.ctaSecondary, hovered && { opacity: 0.9 }]}>
      <Text style={[styles.ctaText, primary && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

/** Public home page for the web. The phone app goes straight to sign-in instead. */
export function Landing() {
  const { wide, xl } = useResponsive();
  const signIn = () => router.push('/login');
  const signUp = () => router.push({ pathname: '/login', params: { mode: 'register' } });
  const cardWidth = xl ? '31.9%' : wide ? '48.5%' : '100%';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ flexGrow: 1 }}>
      <Head>
        <title>Personal AI Agent · seven assistants that work for you</title>
        <meta name="description" content="Tasks, alerts, weather, email, news and travel in one place. Nothing happens without your approval." />
      </Head>
      <PublicNav />

      <View style={styles.hero}>
        <View style={[styles.inner, styles.heroInner, wide && { paddingVertical: 96 }]}>
          <Text style={styles.kicker}>YOUR PERSONAL AI COMMAND CENTER</Text>
          <Text style={[styles.h1, wide && { fontSize: 52, lineHeight: 58 }]}>Seven assistants.{'\n'}One calm day.</Text>
          <Text style={[styles.lead, wide && { fontSize: 19, lineHeight: 28, maxWidth: 640 }]}>
            Personal AI Agent plans your tasks, watches the weather, sorts your email, picks your news and plans your trips —
            and asks before it does anything that matters.
          </Text>
          <View style={styles.heroButtons}>
            <Cta label="Create a free account" primary onPress={signUp} />
            <Cta label="I already have an account" onPress={signIn} />
          </View>
        </View>
      </View>

      <View style={[styles.inner, styles.section]}>
        <Text style={styles.h2}>Meet your agents</Text>
        <View style={styles.grid}>
          {AGENT_ORDER.map((key) => (
            <View key={key} style={[styles.card, { width: cardWidth }]}>
              <View style={[styles.cardIcon, { backgroundColor: AGENTS[key].soft }]}>
                <Ionicons name={AGENTS[key].icon} size={24} color={AGENTS[key].color} />
              </View>
              <Text style={styles.cardTitle}>{AGENTS[key].title}</Text>
              <Text style={styles.cardBody}>{AGENT_COPY[key]}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.inner, styles.section]}>
        <Text style={styles.h2}>How it works</Text>
        <View style={[styles.grid, wide && { flexWrap: 'nowrap' }]}>
          {STEPS.map((s, i) => (
            <View key={s.title} style={[styles.step, { width: wide ? undefined : '100%', flex: wide ? 1 : undefined }]}>
              <Text style={styles.stepNo}>{i + 1}</Text>
              <Ionicons name={s.icon} size={26} color={colors.accent} />
              <Text style={styles.cardTitle}>{s.title}</Text>
              <Text style={styles.cardBody}>{s.body}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.inner, styles.section]}>
        <View style={[styles.banner, wide && { flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[styles.h2, { color: '#fff', marginBottom: 0 }]}>Ready for a calmer morning?</Text>
            <Text style={{ color: '#d6efea', fontSize: 15 }}>Your first brief arrives tomorrow at 07:00.</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={signUp} style={styles.bannerBtn}>
            <Text style={styles.bannerBtnText}>Get started</Text>
          </Pressable>
        </View>
      </View>

      <View style={{ flex: 1 }} />
      <PublicFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  inner: { width: '100%', maxWidth: 1160, alignSelf: 'center', paddingHorizontal: 24 },
  nav: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line },
  navRow: { height: 68, flexDirection: 'row', alignItems: 'center', gap: 10 },
  hero: { backgroundColor: colors.surface },
  heroInner: { paddingVertical: 56, gap: 18 },
  kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, color: colors.accent },
  h1: { fontSize: 37, lineHeight: 43, fontWeight: '800', color: colors.fg, letterSpacing: -1 },
  lead: { fontSize: 16, lineHeight: 24, color: colors.body },
  heroButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  cta: { minHeight: 44, paddingHorizontal: 18, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  ctaPrimary: { backgroundColor: colors.accent },
  ctaSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  ctaText: { fontSize: 14, fontWeight: '700', color: colors.fg },
  section: { paddingVertical: 40, gap: 20 },
  h2: { fontSize: 26, fontWeight: '800', color: colors.fg, letterSpacing: -0.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 20, gap: 10 },
  cardIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.fg },
  cardBody: { fontSize: 14, lineHeight: 21, color: colors.body },
  step: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 20, gap: 10 },
  stepNo: { fontSize: 12, fontWeight: '800', color: colors.muted },
  banner: { backgroundColor: colors.accent, borderRadius: 20, padding: 28, gap: 16 },
  bannerBtn: { backgroundColor: '#fff', minHeight: 48, paddingHorizontal: 22, borderRadius: 12, justifyContent: 'center', alignSelf: 'flex-start' },
  bannerBtnText: { color: colors.accentDark, fontWeight: '800', fontSize: 15 },
  footer: { borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.surface },
  footerInner: { paddingVertical: 20, flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  footerText: { fontSize: 12, color: colors.muted },
});
