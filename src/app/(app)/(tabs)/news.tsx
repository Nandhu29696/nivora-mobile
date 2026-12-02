import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { Card, Pill, Screen, SectionTitle, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import { useResponsive } from '@/core/responsive';
import {
  formatAgo,
  useNewsFeed,
  useNewsPrefs,
  useNewsTopics,
  useRefreshNews,
  useUpdateNewsPrefs,
  type NewsPrefs,
  type NewsStory,
} from '@/core/queries';
import { AGENTS, colors } from '@/core/theme';

const BROWN = AGENTS.news.color;
const DIGEST_TIMES = ['06:30:00', '07:00:00', '08:00:00', '18:00:00'];

const words = (s: string) => s.split(',').map((w) => w.trim()).filter(Boolean);

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress}
      style={[styles.chip, active && { backgroundColor: BROWN, borderColor: BROWN }]}>
      <Text style={[styles.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

function Interests({ prefs, topics, onClose }: { prefs: NewsPrefs; topics: { key: string; label: string }[]; onClose: () => void }) {
  const update = useUpdateNewsPrefs();
  const [keywords, setKeywords] = useState(prefs.keywords.join(', '));
  const [muted, setMuted] = useState(prefs.muted.join(', '));
  const toggleTopic = (key: string) =>
    update.mutate({ topics: prefs.topics.includes(key) ? prefs.topics.filter((t) => t !== key) : [...prefs.topics, key] });

  return (
    <Card style={{ padding: 14, gap: 10 }}>
      <View style={styles.between}>
        <Text style={text.strong}>Your interests</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Close interests" onPress={onClose} hitSlop={10}>
          <Ionicons name="close" size={22} color={colors.fg} />
        </Pressable>
      </View>
      <Text style={text.muted}>Topics</Text>
      <View style={styles.wrap}>
        {topics.map((t) => <Chip key={t.key} label={t.label} active={prefs.topics.includes(t.key)} onPress={() => toggleTopic(t.key)} />)}
      </View>
      <Text style={text.muted}>Keywords to follow (comma separated)</Text>
      <TextInput value={keywords} onChangeText={setKeywords} onEndEditing={() => update.mutate({ keywords: words(keywords) })}
        placeholder="e.g. Leeds, electric cars" placeholderTextColor={colors.muted} style={styles.input} accessibilityLabel="Keywords to follow" />
      <Text style={text.muted}>Hide stories mentioning</Text>
      <TextInput value={muted} onChangeText={setMuted} onEndEditing={() => update.mutate({ muted: words(muted) })}
        placeholder="e.g. celebrity" placeholderTextColor={colors.muted} style={styles.input} accessibilityLabel="Words to hide" />
      <View style={styles.between}>
        <Text style={text.strong}>Daily digest</Text>
        <Switch accessibilityLabel="Daily digest" value={prefs.digest_enabled} trackColor={{ true: colors.accent }}
          onValueChange={(v) => update.mutate({ digest_enabled: v })} />
      </View>
      {prefs.digest_enabled && (
        <View style={styles.wrap}>
          {DIGEST_TIMES.map((t) => (
            <Chip key={t} label={t.slice(0, 5)} active={prefs.digest_time === t} onPress={() => update.mutate({ digest_time: t })} />
          ))}
        </View>
      )}
      <Text style={text.muted}>The digest goes out on your News channel (Alerts → What goes where).</Text>
      {update.isError && <Text style={styles.error}>{errorMessage(update.error)}</Text>}
    </Card>
  );
}

function StoryCard({ story, hero }: { story: NewsStory; hero: boolean }) {
  const topicLabel = story.topic.charAt(0).toUpperCase() + story.topic.slice(1);
  return (
    <Card>
      {hero && <View style={styles.hero}><Text style={[styles.category, { color: BROWN }]}>{topicLabel} · Top story</Text></View>}
      <View style={{ padding: 14, gap: 8 }}>
        {!hero && <Text style={[styles.category, { color: BROWN }]}>{topicLabel} · {formatAgo(story.published_at)}</Text>}
        <Text style={hero ? styles.headline : text.strong}>{story.title}</Text>
        {!!story.summary && <Text style={text.body}>{story.summary}</Text>}
        {story.reason && <Pill label={story.reason} color={colors.accentDark} bg={colors.accentSoft} />}
        <View style={styles.sources}>
          <Text style={text.muted}>{story.sources.length > 1 ? `${story.sources.length} sources:` : 'Source:'}</Text>
          {story.sources.map((s) => (
            <Pressable key={s.url} accessibilityRole="link" accessibilityLabel={`Read on ${s.name}`}
              onPress={() => WebBrowser.openBrowserAsync(s.url)} style={styles.source}>
              <Text style={styles.sourceText}>{s.name}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Card>
  );
}

export default function News() {
  const { wide } = useResponsive();
  const [topic, setTopic] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const topics = useNewsTopics();
  const prefs = useNewsPrefs();
  const feed = useNewsFeed(topic);
  const refresh = useRefreshNews();
  const stories = feed.data ?? [];

  return (
    <Screen
      title="News"
      subtitle={prefs.data?.digest_enabled ? `Digest daily at ${prefs.data.digest_time.slice(0, 5)}` : 'News Agent'}
      right={
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Check for new stories" onPress={() => refresh.mutate()} style={styles.iconBtn}>
            {refresh.isPending ? <ActivityIndicator color={BROWN} /> : <Ionicons name="refresh" size={22} color={colors.fg} />}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Your interests" onPress={() => setEditing((v) => !v)} style={styles.iconBtn}>
            <Ionicons name="options-outline" size={22} color={colors.fg} />
          </Pressable>
        </View>
      }
    >
      {editing && prefs.data && topics.data && (
        <Interests prefs={prefs.data} topics={topics.data} onClose={() => setEditing(false)} />
      )}

      <View style={[styles.feedLayout, wide && styles.feedLayoutWide]}>
        {wide && (
          <View style={styles.topicRail}>
            <Text style={styles.railTitle}>Topics</Text>
            <Pressable accessibilityRole="button" accessibilityState={{ selected: topic === null }} onPress={() => setTopic(null)}
              style={[styles.topicItem, topic === null && styles.topicActive]}>
              <Text style={[styles.topicText, topic === null && styles.topicTextActive]}>For you</Text>
              {topic === null && <Text style={styles.topicCount}>{stories.length}</Text>}
            </Pressable>
            {(topics.data ?? []).map((t) => (
              <Pressable key={t.key} accessibilityRole="button" accessibilityState={{ selected: topic === t.key }} onPress={() => setTopic(t.key)}
                style={[styles.topicItem, topic === t.key && styles.topicActive]}>
                <Text style={[styles.topicText, topic === t.key && styles.topicTextActive]}>{t.label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={[styles.feedContent, wide && styles.feedContentWide]}>
          {!wide && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Chip label="For you" active={topic === null} onPress={() => setTopic(null)} />
              {(topics.data ?? []).map((t) => <Chip key={t.key} label={t.label} active={topic === t.key} onPress={() => setTopic(t.key)} />)}
            </ScrollView>
          )}

          {feed.isLoading ? (
            <ActivityIndicator color={BROWN} />
          ) : feed.isError ? (
            <Text style={styles.error}>{errorMessage(feed.error)}</Text>
          ) : !stories.length ? (
            <Card style={{ padding: 16, gap: 8 }}>
              <Text style={text.strong}>No stories yet</Text>
              <Text style={text.body}>Personal AI Agent checks the news every 30 minutes. Tap refresh to check now.</Text>
            </Card>
          ) : (
            <>
              <StoryCard story={stories[0]} hero />
              {stories.length > 1 && <SectionTitle>More stories</SectionTitle>}
              <View style={wide ? styles.storyGrid : undefined}>
                {stories.slice(1, 15).map((s) => (
                  <View key={s.id} style={wide ? styles.storyTile : undefined}><StoryCard story={s} hero={false} /></View>
                ))}
              </View>
            </>
          )}
          <Text style={text.muted}>
            Personal AI Agent summarises each story from the linked sources and merges duplicate reports. Tap a source to read the original.
          </Text>
        </View>
      </View>

    </Screen>
  );
}

const styles = StyleSheet.create({
  feedLayout: { gap: 14 },
  feedLayoutWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 22 },
  topicRail: { width: 210, gap: 4, padding: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.56)' },
  railTitle: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.7, paddingHorizontal: 10, paddingVertical: 8 },
  topicItem: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, borderRadius: 10 },
  topicActive: { backgroundColor: colors.surface },
  topicText: { fontSize: 14, color: colors.body },
  topicTextActive: { color: colors.fg, fontWeight: '600' },
  topicCount: { fontSize: 12, color: colors.muted },
  feedContent: { gap: 16 },
  feedContentWide: { flex: 1, minWidth: 0 },
  storyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  storyTile: { width: '49%', minWidth: 280 },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 36, paddingHorizontal: 12, borderRadius: 99, justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.fg },
  input: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 12, fontSize: 14, color: colors.fg, backgroundColor: colors.bg },
  hero: { height: 72, backgroundColor: AGENTS.news.soft, justifyContent: 'flex-end', padding: 14 },
  category: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  headline: { fontSize: 18, fontWeight: '700', color: colors.fg, lineHeight: 24 },
  sources: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  source: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line },
  sourceText: { fontSize: 12, fontWeight: '600', color: colors.accentDark },
  error: { color: colors.danger, fontSize: 13 },
});
