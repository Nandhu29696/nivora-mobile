import { Ionicons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { api, errorMessage } from '@/core/api';
import { AGENTS, colors, radius, shadow, type AgentKey } from '@/core/theme';

type AskResult = { agent: string; status: string; summary: string };
type AskResponse = { routed_to: string[]; results: AskResult[] };

const SUGGESTIONS = ['What’s due today?', 'Will it rain today?', 'Any email to answer?', 'Plan a trip'];

/**
 * "How can I help?": asks the supervisor, which routes the question to the right agents and
 * shows each agent's answer. Answers only; anything that changes data still needs approval.
 * On the web, Ctrl+K / ⌘K focuses it.
 */
export function AssistantBar({ compact }: { compact?: boolean }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const ask = useMutation({
    mutationFn: (q: string) => api.post<AskResponse>('/api/v1/agents/ask', { text: q }).then((r) => r.data),
  });
  const web = Platform.OS === 'web';
  const mac = web && /Mac/i.test(globalThis.navigator?.platform ?? '');

  useEffect(() => {
    if (!web) return;
    const doc = (globalThis as { document?: Document }).document;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    doc?.addEventListener('keydown', onKey);
    return () => doc?.removeEventListener('keydown', onKey);
  }, [web]);

  const submit = (q = text) => {
    const question = q.trim();
    if (!question) return;
    setText(question);
    setOpen(true);
    ask.mutate(question);
  };
  const results = ask.data?.results ?? [];

  return (
    <View style={[styles.wrap, compact && { width: '100%' }]}>
      <View style={[styles.bar, focused && styles.barFocused]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Ask" onPress={() => input.current?.focus()} style={styles.mic}>
          <Ionicons name="sparkles-outline" size={18} color={colors.accentDark} />
        </Pressable>
        <TextInput ref={input} value={text} onChangeText={setText} onFocus={() => { setOpen(true); setFocused(true); }} onBlur={() => setFocused(false)}
          onSubmitEditing={() => submit()} returnKeyType="search" placeholder="How can I help?"
          placeholderTextColor={colors.body} style={styles.input} accessibilityLabel="Ask Personal AI Agent" />
        {web && !compact && !text && <View style={styles.kbd}><Text style={styles.kbdText}>{mac ? '⌘ K' : 'Ctrl K'}</Text></View>}
        {!!text && (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear" onPress={() => { setText(''); ask.reset(); }} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>

      {open && (ask.isPending || ask.data || ask.isError || !text) && (
        <View style={[styles.dropdown, compact && styles.dropdownCompact]}>
          {ask.isPending ? (
            <View style={styles.center}><ActivityIndicator color={colors.accent} /></View>
          ) : ask.isError ? (
            <Text style={styles.error}>{errorMessage(ask.error)}</Text>
          ) : results.length ? (
            results.map((r) => {
              const key = (r.agent in AGENTS ? r.agent : 'notification') as AgentKey;
              return (
                <Pressable key={r.agent} accessibilityRole="button"
                  onPress={() => { setOpen(false); router.push(AGENTS[key].href); }}
                  style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.result, hovered && { backgroundColor: colors.bg }]}>
                  <View style={[styles.agentIcon, { backgroundColor: AGENTS[key].soft }]}>
                    <Ionicons name={AGENTS[key].icon} size={17} color={AGENTS[key].color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultAgent}>{AGENTS[key].title}</Text>
                    <Text style={styles.resultText}>{r.summary || 'No answer yet.'}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.muted} />
                </Pressable>
              );
            })
          ) : (
            <View style={{ gap: 6 }}>
              <Text style={styles.hint}>Try asking</Text>
              <View style={styles.suggestions}>
                {SUGGESTIONS.map((sg) => (
                  <Pressable key={sg} accessibilityRole="button" onPress={() => submit(sg)} style={styles.suggestion}>
                    <Text style={styles.suggestionText}>{sg}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
          <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={styles.close}>
            <Text style={styles.hint}>Close</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative', zIndex: 20, flex: 1, maxWidth: 520 },
  // A clear pill-shaped field: white, with a visible border that turns the accent colour on focus.
  bar: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingLeft: 5, paddingRight: 14,
    borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.88)', borderWidth: 1, borderColor: '#d9deea', ...shadow.card,
  },
  barFocused: { borderColor: colors.accent, backgroundColor: colors.surface },
  mic: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, fontSize: 16, color: colors.fg, paddingVertical: 10, minWidth: 80, outlineStyle: 'none' } as object,
  kbd: { borderWidth: 1, borderColor: '#c9cfdc', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  kbdText: { fontSize: 12, color: colors.muted, fontWeight: '500' },
  dropdown: {
    position: 'absolute', top: 58, left: 0, width: 460, maxWidth: '100%', backgroundColor: colors.surface,
    borderRadius: radius.lg, padding: 10, gap: 4, borderWidth: 1, borderColor: colors.line, ...shadow.panel,
  },
  dropdownCompact: { width: '100%' },
  center: { padding: 16, alignItems: 'center' },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: radius.md },
  agentIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  resultAgent: { fontSize: 12, fontWeight: '600', color: colors.muted },
  resultText: { fontSize: 14, color: colors.fg, lineHeight: 20 },
  hint: { fontSize: 12, color: colors.muted, paddingHorizontal: 6 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 6, paddingBottom: 6 },
  suggestion: { backgroundColor: colors.chip, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8 },
  suggestionText: { fontSize: 13, color: colors.fg },
  close: { alignSelf: 'flex-end', padding: 6 },
  error: { color: colors.danger, fontSize: 13, padding: 10 },
});
