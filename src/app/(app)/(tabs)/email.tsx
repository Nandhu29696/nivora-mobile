import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, Pill, Screen, go, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import { connectGoogle } from '@/core/connect';
import {
  formatAgo,
  useDraftReply,
  useEmailMessages,
  useEmailOverview,
  useSaveDraft,
  useSyncEmail,
  useTasksFromThread,
  useThreadSummary,
  type Draft,
  type EmailCategory,
  type EmailMessage,
} from '@/core/queries';
import { AGENTS, colors } from '@/core/theme';

const PURPLE = AGENTS.email.color;
const COUNTS: { key: EmailCategory; label: string }[] = [
  { key: 'needs_reply', label: 'Need reply' },
  { key: 'bills', label: 'Bills' },
  { key: 'updates', label: 'Updates' },
  { key: 'low_priority', label: 'Low priority' },
];
const TAGS: Record<EmailCategory, string> = {
  needs_reply: 'Needs reply', bills: 'Bill', updates: 'Update', low_priority: 'Low', other: 'Other',
};

function ConnectGmail({ reconnect }: { reconnect: boolean }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const connect = async () => {
    setBusy(true);
    const outcome = await connectGoogle('gmail');
    setMessage(outcome.ok ? 'Connected. Your recent email is being sorted…' : outcome.message);
    await Promise.all([qc.invalidateQueries({ queryKey: ['email'] }), qc.invalidateQueries({ queryKey: ['integrations'] })]);
    setBusy(false);
  };
  return (
    <Card style={{ padding: 16, gap: 10 }}>
      <Ionicons name="mail-outline" size={28} color={PURPLE} />
      <Text style={text.strong}>{reconnect ? 'Reconnect Gmail' : 'Connect Gmail'}</Text>
      <Text style={text.body}>
        Personal AI Agent reads your last 14 days of email, sorts it, summarises threads and drafts replies.
        It saves drafts only when you approve, and it never sends email.
      </Text>
      {message && <Text style={text.muted}>{message}</Text>}
      <View style={{ flexDirection: 'row' }}>
        <Button label={busy ? 'Opening Google…' : reconnect ? 'Reconnect' : 'Connect Gmail'} icon="logo-google" color={PURPLE} disabled={busy} onPress={connect} />
      </View>
    </Card>
  );
}

function ThreadPanel({ message, aiEnabled }: { message: EmailMessage; aiEnabled: boolean }) {
  const summary = useThreadSummary(message.thread_id);
  const makeTasks = useTasksFromThread();
  const draftReply = useDraftReply();
  const saveDraft = useSaveDraft();
  const [draft, setDraft] = useState<Draft | null>(null);

  return (
    <View style={styles.panel}>
      {summary.isLoading ? (
        <ActivityIndicator color={PURPLE} />
      ) : summary.isError ? (
        <Text style={styles.error}>{errorMessage(summary.error)}</Text>
      ) : summary.data && (
        <>
          <Text style={[styles.label, { color: PURPLE }]}>
            {summary.data.generated_by === 'llm' ? 'Thread summary' : 'Latest messages'}
          </Text>
          {summary.data.summary.map((line) => <Text key={line} style={text.body}>•  {line}</Text>)}
          {!!summary.data.action_items.length && (
            <>
              <Text style={[styles.label, { color: PURPLE, marginTop: 4 }]}>To do</Text>
              {summary.data.action_items.map((a) => (
                <Text key={a.title} style={text.body}>☐  {a.title}{a.due_hint ? ` (${a.due_hint})` : ''}</Text>
              ))}
            </>
          )}
        </>
      )}

      {makeTasks.isSuccess ? (
        <Pressable accessibilityRole="link" hitSlop={8} onPress={go('/approvals')}><Text style={styles.ok}>Sent {makeTasks.data.length} task(s) for your approval ›</Text></Pressable>
      ) : null}
      {saveDraft.isSuccess ? (
        <Pressable accessibilityRole="link" hitSlop={8} onPress={go('/approvals')}><Text style={styles.ok}>Draft sent for your approval. Once approved it’s saved in Gmail Drafts ›</Text></Pressable>
      ) : null}
      {(makeTasks.isError || draftReply.isError || saveDraft.isError) && (
        <Text style={styles.error}>{errorMessage(makeTasks.error ?? draftReply.error ?? saveDraft.error)}</Text>
      )}

      {draft && !saveDraft.isSuccess ? (
        <View style={{ gap: 8 }}>
          <Text style={text.muted}>To {draft.to} · {draft.subject}</Text>
          <TextInput value={draft.body} onChangeText={(body) => setDraft({ ...draft, body })} multiline
            style={styles.draft} accessibilityLabel="Reply draft" textAlignVertical="top" />
          <View style={styles.actions}>
            <Button label="Save to Gmail drafts" color={PURPLE} disabled={saveDraft.isPending || !draft.body.trim()}
              onPress={() => saveDraft.mutate(draft)} />
            <Button label="Discard" variant="secondary" onPress={() => setDraft(null)} />
          </View>
        </View>
      ) : !saveDraft.isSuccess && (
        <View style={styles.actions}>
          {!!summary.data?.action_items.length && !makeTasks.isSuccess && (
            <Button label={`Make ${summary.data.action_items.length} task${summary.data.action_items.length > 1 ? 's' : ''}`}
              variant="secondary" disabled={makeTasks.isPending} onPress={() => makeTasks.mutate(message.thread_id)} />
          )}
          <Button label={draftReply.isPending ? 'Drafting…' : 'Draft reply'} variant="secondary" disabled={draftReply.isPending}
            onPress={() => draftReply.mutate({ threadId: message.thread_id }, { onSuccess: setDraft })} />
        </View>
      )}
      {!aiEnabled && <Text style={text.muted}>Summaries and drafts get smarter once an AI model is set up on the server.</Text>}
    </View>
  );
}

export default function Email() {
  const overview = useEmailOverview();
  const [category, setCategory] = useState<EmailCategory | null>('needs_reply');
  const [open, setOpen] = useState<string | null>(null);
  const connected = overview.data?.status === 'active';
  const messages = useEmailMessages(category, connected);
  const sync = useSyncEmail();
  const o = overview.data;

  return (
    <Screen
      title="Email"
      subtitle={connected ? `Gmail · ${o?.last_sync_at ? `checked ${formatAgo(o.last_sync_at)}` : 'first sync in progress'}` : 'Email Agent'}
      right={connected && (
        <Pressable accessibilityRole="button" accessibilityLabel="Check for new email" onPress={() => sync.mutate()} style={styles.iconBtn}>
          {sync.isPending ? <ActivityIndicator color={PURPLE} /> : <Ionicons name="refresh" size={22} color={colors.fg} />}
        </Pressable>
      )}
    >
      {overview.isLoading ? (
        <ActivityIndicator color={PURPLE} />
      ) : overview.isError ? (
        <Text style={styles.error}>{errorMessage(overview.error)}</Text>
      ) : !connected ? (
        <ConnectGmail reconnect={o?.status === 'needs_reauth'} />
      ) : (
        <>
          <View style={styles.counts}>
            {COUNTS.map((c) => {
              const active = category === c.key;
              return (
                <Pressable key={c.key} accessibilityRole="button" accessibilityState={{ selected: active }}
                  onPress={() => setCategory(active ? null : c.key)}
                  style={[styles.count, active && { backgroundColor: PURPLE, borderColor: PURPLE }]}>
                  <Text style={[text.big, active && { color: '#fff' }]}>{o?.counts[c.key] ?? 0}</Text>
                  <Text style={[styles.countLabel, active && { color: '#fff' }]}>{c.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {o?.last_error && <Text style={styles.error}>Last check failed: {o.last_error}</Text>}

          {messages.isLoading ? (
            <ActivityIndicator color={PURPLE} />
          ) : !messages.data?.length ? (
            <Text style={text.muted}>{category ? 'Nothing in this group from the last week.' : 'No email from the last 14 days yet.'}</Text>
          ) : (
            <Card>
              {messages.data.map((m, i) => {
                const expanded = open === m.gmail_id;
                return (
                  <View key={m.gmail_id} style={i < messages.data.length - 1 && styles.divider}>
                    <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
                      onPress={() => setOpen(expanded ? null : m.gmail_id)} style={styles.message}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={styles.between}>
                          <Text style={[text.strong, m.is_unread && { fontWeight: '700' }]} numberOfLines={1}>{m.from_name ?? m.from_addr}</Text>
                          <Text style={text.muted}>{formatAgo(m.received_at)}</Text>
                        </View>
                        <Text style={text.body} numberOfLines={1}>{m.subject || '(no subject)'}</Text>
                        {!expanded && <Text style={text.muted} numberOfLines={1}>{m.snippet}</Text>}
                      </View>
                      {!category && <Pill label={TAGS[m.category]} color={colors.body} bg={colors.lineSoft} />}
                    </Pressable>
                    {expanded && <ThreadPanel message={m} aiEnabled={!!o?.ai_enabled} />}
                  </View>
                );
              })}
            </Card>
          )}
          <Text style={[text.muted, { textAlign: 'center' }]}>Personal AI Agent reads and drafts. It never sends email.</Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  counts: { flexDirection: 'row', gap: 6 },
  count: { flex: 1, padding: 8, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  countLabel: { fontSize: 12, color: colors.muted },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  message: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  panel: { paddingHorizontal: 14, paddingBottom: 14, gap: 6 },
  label: { fontSize: 12, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 6 },
  draft: { minHeight: 120, borderRadius: 12, borderWidth: 1, borderColor: '#cbbde3', padding: 12, fontSize: 14, lineHeight: 20, color: colors.fg, backgroundColor: colors.bg },
  ok: { color: colors.accentDark, fontWeight: '600', fontSize: 14, marginTop: 4 },
  error: { color: colors.danger, fontSize: 13 },
});
