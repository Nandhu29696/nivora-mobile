import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, Chip, Pill, Screen, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import {
  formatDue,
  useBulkTasks,
  useCreateTask,
  useDeleteTask,
  useProposeReminder,
  useTaskSummary,
  useTasks,
  useUpdateTask,
  type Task,
  type TaskView,
} from '@/core/queries';
import { AGENTS, colors, radius, type AgentKey } from '@/core/theme';

/** Desktop web layout for Tasks: views | table | detail. The phone layout is in app/(app)/(tabs)/tasks.tsx. */

const VIEWS: { key: TaskView; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { key: 'today', label: 'Today', icon: 'sunny-outline' },
  { key: 'overdue', label: 'Overdue', icon: 'alert-circle-outline' },
  { key: 'upcoming', label: 'Upcoming', icon: 'calendar-outline' },
  { key: 'someday', label: 'Someday', icon: 'albums-outline' },
  { key: 'done', label: 'Done', icon: 'checkmark-done-outline' },
];
const PRIORITIES: Task['priority'][] = ['high', 'normal', 'low'];
const PRIORITY_TONE: Record<Task['priority'], { color: string; bg: string; label: string }> = {
  high: { color: colors.danger, bg: colors.dangerSoft, label: 'High' },
  normal: { color: colors.body, bg: colors.chip, label: 'Normal' },
  low: { color: colors.muted, bg: colors.lineSoft, label: 'Low' },
};

function at(day: 'today' | 'tomorrow' | 'week', hour: number): string {
  const d = new Date();
  if (day === 'tomorrow') d.setDate(d.getDate() + 1);
  if (day === 'week') d.setDate(d.getDate() + 7);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}
const DUE_CHOICES: { label: string; value: () => string | null }[] = [
  { label: 'Today 18:00', value: () => at('today', 18) },
  { label: 'Tomorrow 9:00', value: () => at('tomorrow', 9) },
  { label: 'Next week', value: () => at('week', 9) },
  { label: 'No date', value: () => null },
];

const isTyping = () => {
  const el = (globalThis as { document?: Document }).document?.activeElement;
  return !!el && ['INPUT', 'TEXTAREA'].includes(el.tagName);
};

function Check({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label}
      onPress={onPress} hitSlop={6} style={[styles.check, on && styles.checkOn]}>
      {on && <Ionicons name="checkmark" size={14} color="#fff" />}
    </Pressable>
  );
}

function QuickAdd({ inputRef }: { inputRef: React.RefObject<ComponentRef<typeof TextInput> | null> }) {
  const create = useCreateTask();
  const [title, setTitle] = useState('');
  const [due, setDue] = useState(0);
  const [priority, setPriority] = useState<Task['priority']>('normal');
  const add = () => {
    if (!title.trim()) return;
    create.mutate({ title: title.trim(), due_at: DUE_CHOICES[due].value(), priority }, { onSuccess: () => setTitle('') });
  };
  return (
    <Card style={styles.quick}>
      <View style={styles.quickRow}>
        <Ionicons name="add-circle-outline" size={22} color={colors.muted} />
        <TextInput ref={inputRef} value={title} onChangeText={setTitle} onSubmitEditing={add} placeholder="Add a task  (press N)"
          placeholderTextColor={colors.muted} style={styles.quickInput} accessibilityLabel="New task title" />
        <Button label={create.isPending ? 'Adding…' : 'Add task'} disabled={!title.trim() || create.isPending} onPress={add} />
      </View>
      <View style={styles.quickOptions}>
        {DUE_CHOICES.map((d, i) => (
          <Chip key={d.label} label={d.label} icon={due === i ? 'checkmark' : undefined} tone={due === i ? 'accent' : 'default'} onPress={() => setDue(i)} />
        ))}
        <View style={styles.sep} />
        {PRIORITIES.map((p) => (
          <Chip key={p} label={PRIORITY_TONE[p].label} icon={priority === p ? 'checkmark' : undefined} tone={priority === p ? 'accent' : 'default'} onPress={() => setPriority(p)} />
        ))}
      </View>
      {create.isError && <Text style={styles.error}>{errorMessage(create.error)}</Text>}
    </Card>
  );
}

function Detail({ task, onClose }: { task: Task; onClose: () => void }) {
  const update = useUpdateTask();
  const remove = useDeleteTask();
  const remind = useProposeReminder();
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? '');
  const dirty = title.trim() !== task.title || notes !== (task.notes ?? '');
  const done = task.status === 'done';

  return (
    <Card style={styles.detail}>
      <View style={styles.detailHead}>
        <Text style={styles.detailLabel}>Task</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Close task" onPress={onClose} hitSlop={8}>
          <Ionicons name="close" size={22} color={colors.fg} />
        </Pressable>
      </View>
      <TextInput value={title} onChangeText={setTitle} style={styles.detailTitle} accessibilityLabel="Task title" multiline />
      <TextInput value={notes} onChangeText={setNotes} placeholder="Notes" placeholderTextColor={colors.muted}
        style={styles.notes} multiline accessibilityLabel="Task notes" />
      {dirty && (
        <Button label={update.isPending ? 'Saving…' : 'Save changes'} disabled={!title.trim() || update.isPending}
          onPress={() => update.mutate({ id: task.id, title: title.trim(), notes: notes || null })} />
      )}

      <Text style={styles.detailLabel}>Due · {task.due_at ? formatDue(task.due_at) : 'no date'}</Text>
      <View style={styles.wrap}>
        {DUE_CHOICES.map((d) => (
          <Chip key={d.label} label={d.label} onPress={() => update.mutate({ id: task.id, due_at: d.value() })} />
        ))}
      </View>
      <Text style={styles.detailLabel}>Priority</Text>
      <View style={styles.wrap}>
        {PRIORITIES.map((p) => (
          <Chip key={p} label={PRIORITY_TONE[p].label} tone={task.priority === p ? 'accent' : 'default'}
            icon={task.priority === p ? 'checkmark' : undefined} onPress={() => update.mutate({ id: task.id, priority: p })} />
        ))}
      </View>

      <View style={styles.detailActions}>
        <Chip label={done ? 'Mark as open' : 'Mark as complete'} icon={done ? 'refresh' : 'checkmark'} tone="accent"
          onPress={() => update.mutate({ id: task.id, done: !done })} />
        {!done && (remind.isSuccess
          ? <Chip label="Reminder sent for approval" icon="time-outline" onPress={() => router.push('/approvals')} />
          : <Chip label="Remind me" icon="notifications-outline" disabled={remind.isPending} onPress={() => remind.mutate({ taskId: task.id })} />)}
        <Chip label="Delete" icon="trash-outline" tone="danger" onPress={() => {
          if (globalThis.confirm?.(`Delete “${task.title}”?`)) remove.mutate(task.id, { onSuccess: onClose });
        }} />
      </View>
      {(update.error || remove.error || remind.error) && (
        <Text style={styles.error}>{errorMessage(update.error ?? remove.error ?? remind.error)}</Text>
      )}
      <Text style={text.muted}>
        {AGENTS[(task.source_agent in AGENTS ? task.source_agent : 'task') as AgentKey].title}
        {task.source_agent === 'user' ? ' · added by you' : ''}
      </Text>
    </Card>
  );
}

export function TasksDesktop() {
  const params = useLocalSearchParams<{ view?: string; task?: string }>();
  const view = (VIEWS.some((v) => v.key === params.view) ? params.view : 'today') as TaskView;
  const tasks = useTasks(view);
  const summary = useTaskSummary();
  const bulk = useBulkTasks();
  const update = useUpdateTask();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const rows = useMemo(() => tasks.data ?? [], [tasks.data]);
  const open = rows.find((t) => t.id === params.task) ?? null;
  const s = summary.data;
  const counts: Partial<Record<TaskView, number>> = s ? {
    today: s.today_open, overdue: s.overdue, upcoming: s.upcoming, someday: s.someday, done: s.today_done,
  } : {};

  const setView = (v: TaskView) => { setSelected(new Set()); router.setParams({ view: v, task: undefined }); };
  const openTask = (id?: string) => router.setParams({ task: id });
  const toggle = (id: string) => setSelected((cur) => {
    const next = new Set(cur);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const allOn = rows.length > 0 && rows.every((t) => selected.has(t.id));

  useEffect(() => {
    const doc = (globalThis as { document?: Document }).document;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'n' && !e.ctrlKey && !e.metaKey && !isTyping()) { e.preventDefault(); input.current?.focus(); }
      if (e.key === 'Escape' && !isTyping()) router.setParams({ task: undefined });
    };
    doc?.addEventListener('keydown', onKey);
    return () => doc?.removeEventListener('keydown', onKey);
  }, []);

  return (
    <Screen width="full" title="Tasks" subtitle={s ? `${s.today_open} due today · ${s.overdue} overdue · ${s.upcoming} upcoming` : undefined}>
      <View style={styles.layout}>
        <View style={styles.side} accessibilityRole="tablist">
          {VIEWS.map((v) => {
            const active = v.key === view;
            return (
              <Pressable key={v.key} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => setView(v.key)}
                style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.sideItem, active && styles.sideActive, hovered && !active && styles.sideHover]}>
                <Ionicons name={v.icon} size={18} color={v.key === 'overdue' && counts.overdue ? colors.danger : active ? colors.fg : colors.body} />
                <Text style={[styles.sideText, active && { color: colors.fg, fontWeight: '600' }]}>{v.label}</Text>
                {counts[v.key] !== undefined && <Text style={styles.sideCount}>{counts[v.key]}</Text>}
              </Pressable>
            );
          })}
        </View>

        <View style={styles.main}>
          <QuickAdd inputRef={input} />

          {selected.size > 0 && (
            <View style={styles.bulk}>
              <Text style={styles.bulkText}>{selected.size} selected</Text>
              {view !== 'done' && (
                <Chip label="Mark complete" icon="checkmark" tone="accent" disabled={bulk.isPending}
                  onPress={() => bulk.mutate({ ids: [...selected], action: 'done' }, { onSuccess: () => setSelected(new Set()) })} />
              )}
              <Chip label="Delete" icon="trash-outline" tone="danger" disabled={bulk.isPending} onPress={() => {
                if (globalThis.confirm?.(`Delete ${selected.size} task${selected.size > 1 ? 's' : ''}?`)) {
                  bulk.mutate({ ids: [...selected], action: 'delete' }, { onSuccess: () => setSelected(new Set()) });
                }
              }} />
              <Chip label="Clear" onPress={() => setSelected(new Set())} />
            </View>
          )}

          <Card>
            <View style={[styles.tr, styles.th]}>
              <Check on={allOn} label="Select all" onPress={() => setSelected(allOn ? new Set() : new Set(rows.map((t) => t.id)))} />
              <Text style={[styles.thText, { flex: 1 }]}>Task</Text>
              <Text style={[styles.thText, styles.colDue]}>Due</Text>
              <Text style={[styles.thText, styles.colPri]}>Priority</Text>
              {!open && <Text style={[styles.thText, styles.colFrom]}>From</Text>}
              <View style={styles.colAct} />
            </View>
            {tasks.isLoading ? (
              <View style={styles.emptyRow}><ActivityIndicator color={colors.accent} /></View>
            ) : tasks.isError ? (
              <View style={styles.emptyRow}><Text style={styles.error}>{errorMessage(tasks.error)}</Text></View>
            ) : !rows.length ? (
              <View style={styles.emptyRow}>
                <Ionicons name="checkmark-done-outline" size={28} color={colors.accent} />
                <Text style={text.strong}>{view === 'done' ? 'Nothing completed yet' : 'Nothing here'}</Text>
                <Text style={text.muted}>{view === 'done' ? 'Completed tasks show up here.' : 'Add a task above, or press N.'}</Text>
              </View>
            ) : rows.map((t) => {
              const overdue = t.status === 'open' && !!t.due_at && new Date(t.due_at) < new Date();
              const agent = (t.source_agent in AGENTS ? t.source_agent : 'task') as AgentKey;
              const isOpen = open?.id === t.id;
              return (
                <Pressable key={t.id} onPress={() => openTask(isOpen ? undefined : t.id)}
                  style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.tr, styles.row, (hovered || isOpen) && styles.rowHover, isOpen && styles.rowOpen]}>
                  <Check on={selected.has(t.id)} label={`Select ${t.title}`} onPress={() => toggle(t.id)} />
                  <View style={{ flex: 1, gap: 2, minWidth: 140 }}>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Open ${t.title}`} onPress={() => openTask(isOpen ? undefined : t.id)}>
                      <Text style={[styles.title, t.status === 'done' && styles.doneText]} numberOfLines={1}>{t.title}</Text>
                    </Pressable>
                    {!!t.notes && <Text style={text.muted} numberOfLines={1}>{t.notes}</Text>}
                  </View>
                  <Text style={[styles.cell, styles.colDue, overdue && { color: colors.danger, fontWeight: '600' }]} numberOfLines={1}>
                    {t.due_at ? formatDue(t.due_at) : '—'}
                  </Text>
                  <View style={styles.colPri}>
                    <Pill label={PRIORITY_TONE[t.priority].label} color={PRIORITY_TONE[t.priority].color} bg={PRIORITY_TONE[t.priority].bg} />
                  </View>
                  {!open && (
                    <View style={[styles.colFrom, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
                      <Ionicons name={AGENTS[agent].icon} size={15} color={AGENTS[agent].color} />
                      <Text style={styles.cell} numberOfLines={1}>{t.source_agent === 'user' ? 'You' : AGENTS[agent].short}</Text>
                    </View>
                  )}
                  <View style={styles.colAct}>
                    <Pressable accessibilityRole="button" accessibilityLabel={t.status === 'done' ? `Reopen ${t.title}` : `Complete ${t.title}`}
                      onPress={() => update.mutate({ id: t.id, done: t.status !== 'done' })} hitSlop={6}
                      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.rowBtn, hovered && { backgroundColor: colors.accentSoft }]}>
                      <Ionicons name={t.status === 'done' ? 'arrow-undo-outline' : 'checkmark'} size={17} color={colors.accentDark} />
                    </Pressable>
                  </View>
                </Pressable>
              );
            })}
          </Card>
        </View>

        {open && <View style={styles.detailCol}><Detail key={open.id} task={open} onClose={() => openTask(undefined)} /></View>}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  layout: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  side: { width: 200, gap: 4 },
  sideItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11, borderRadius: radius.md },
  sideActive: { backgroundColor: colors.surface },
  sideHover: { backgroundColor: 'rgba(255,255,255,0.55)' },
  sideText: { flex: 1, fontSize: 15, color: colors.body },
  sideCount: { fontSize: 13, color: colors.muted, fontVariant: ['tabular-nums'] },
  main: { flex: 1, gap: 14, minWidth: 0 },
  quick: { padding: 14, gap: 12 },
  quickRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  quickInput: { flex: 1, fontSize: 16, color: colors.fg, paddingVertical: 10 },
  quickOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  sep: { width: 1, height: 24, backgroundColor: colors.line, marginHorizontal: 4 },
  bulk: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, paddingLeft: 16, borderRadius: radius.pill, backgroundColor: colors.surface },
  bulkText: { fontSize: 14, fontWeight: '600', color: colors.fg, marginRight: 6 },
  tr: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16 },
  th: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.lineSoft, backgroundColor: 'rgba(242,244,249,0.6)' },
  thText: { fontSize: 12, fontWeight: '600', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  row: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  rowHover: { backgroundColor: colors.bg },
  rowOpen: { backgroundColor: colors.accentSoft },
  title: { fontSize: 15, fontWeight: '500', color: colors.fg },
  doneText: { color: colors.muted, textDecorationLine: 'line-through' },
  cell: { fontSize: 14, color: colors.body },
  colDue: { width: 136 },
  colPri: { width: 84 },
  colFrom: { width: 96 },
  colAct: { width: 36, alignItems: 'flex-end' },
  rowBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  check: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: '#b9c0cc', alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  emptyRow: { alignItems: 'center', gap: 6, paddingVertical: 36 },
  detailCol: { width: 340 },
  detail: { padding: 18, gap: 12 },
  detailHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel: { fontSize: 12, fontWeight: '600', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  detailTitle: { fontSize: 20, fontWeight: '600', color: colors.fg, padding: 0 },
  notes: { minHeight: 90, fontSize: 15, lineHeight: 22, color: colors.body, backgroundColor: colors.bg, borderRadius: radius.sm, padding: 12, textAlignVertical: 'top' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  detailActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  error: { color: colors.danger, fontSize: 13 },
});
