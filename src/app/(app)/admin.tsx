import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { TextField } from '@/components/fields';
import { AdminTable } from '@/components/desktop/admin-table';
import { Avatar } from '@/components/profile-menu';
import { Card, IconButton, Panel, Pill, Screen, SectionTitle, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import { useAuth } from '@/core/auth-store';
import {
  isAdmin, useAdminAudit, useAdminOperations, useAdminRequestLogs, useAdminStats, useAdminUsers,
  useChangeRole, useChangeStatus, type AdminUser,
} from '@/core/queries';
import { useResponsive } from '@/core/responsive';
import { colors } from '@/core/theme';

const FILTERS: { key: string | null; label: string }[] = [
  { key: null, label: 'All' }, { key: 'admin', label: 'Admins' }, { key: 'user', label: 'Members' },
];

function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: 'Yes', style: 'destructive', onPress: onYes }]);
}

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never';

const whenTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString() : '—';

function Action({ label, danger, onPress, disabled }: { label: string; danger?: boolean; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.action, hovered && { backgroundColor: colors.bg }, disabled && { opacity: 0.5 }]}>
      <Text style={[styles.actionText, danger && { color: colors.danger }]}>{label}</Text>
    </Pressable>
  );
}

function UserCard({ u, me, wide }: { u: AdminUser; me: string | undefined; wide: boolean }) {
  const role = useChangeRole();
  const status = useChangeStatus();
  const admin = u.roles.includes('admin');
  const self = u.id === me;
  const busy = role.isPending || status.isPending;
  const error = role.error ?? status.error;
  return (
    <Card style={[styles.userCard, wide && { width: '49%' }]}>
      <View style={styles.userTop}>
        <Avatar user={{ ...u, avatar_url: null, email_verified: false }} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={text.strong} numberOfLines={1}>{u.display_name ?? u.email.split('@')[0]}{self ? ' (you)' : ''}</Text>
          <Text style={text.muted} numberOfLines={1}>{u.email}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {admin && <Pill label="Admin" color={colors.warn} bg={colors.warnSoft} />}
          {u.status !== 'active' && <Pill label="Disabled" color={colors.danger} bg={colors.dangerSoft} />}
        </View>
      </View>
      <Text style={text.muted}>
        Joined {when(u.created_at)} · last sign-in {when(u.last_login_at)} · {u.sign_in_methods.join(', ') || 'no sign-in'}
      </Text>
      {!self && (
        <View style={styles.actions}>
          <Action label={admin ? 'Remove admin' : 'Make admin'} disabled={busy}
            onPress={() => confirm(admin ? 'Remove admin role?' : 'Make this user an admin?',
              `${u.email} ${admin ? 'will lose' : 'will get'} access to the admin area.`,
              () => role.mutate({ id: u.id, role: 'admin', grant: !admin }))} />
          <Action label={u.status === 'active' ? 'Disable account' : 'Enable account'} danger={u.status === 'active'} disabled={busy}
            onPress={() => confirm(u.status === 'active' ? 'Disable this account?' : 'Enable this account?',
              u.status === 'active' ? `${u.email} is signed out everywhere and can't sign in until enabled.` : `${u.email} can sign in again.`,
              () => status.mutate({ id: u.id, status: u.status === 'active' ? 'disabled' : 'active' }))} />
        </View>
      )}
      {error && <Text style={styles.error} accessibilityRole="alert">{errorMessage(error)}</Text>}
    </Card>
  );
}

function OperationsPanel() {
  const { wide } = useResponsive();
  const [requestQuery, setRequestQuery] = useState('');
  const [statusCode, setStatusCode] = useState('');
  const [auditQuery, setAuditQuery] = useState('');
  const operations = useAdminOperations();
  const requests = useAdminRequestLogs(requestQuery, statusCode);
  const audit = useAdminAudit(auditQuery);
  const failedJobs = operations.data?.jobs.filter((job) => job.last_status === 'failed').length ?? 0;
  const failedRuns = operations.data?.recent_runs.filter((run) => run.status === 'failed').length ?? 0;
  const onlineWorkers = operations.data?.workers.filter((worker) => worker.online).length ?? 0;

  return (
    <View style={styles.operations}>
      <Panel title="Live operations" subtitle="Automatically refreshed every 15 seconds"
        actions={
          <IconButton icon="refresh" label="Refresh operations"
            onPress={() => {
              void operations.refetch();
              void requests.refetch();
              void audit.refetch();
            }} />
        }>
        <View style={styles.metricGrid}>
          <Metric label="Workers online" value={operations.isLoading ? '—' : `${onlineWorkers}`}
            detail={`${operations.data?.workers.length ?? 0} known`} icon="server-outline" />
          <Metric label="Jobs monitored" value={operations.isLoading ? '—' : `${operations.data?.jobs.length ?? 0}`}
            detail={`${failedJobs} currently failing`} icon="pulse-outline" danger={failedJobs > 0} />
          <Metric label="Recent failures" value={operations.isLoading ? '—' : `${failedRuns}`}
            detail="Last 50 meaningful runs" icon="warning-outline" danger={failedRuns > 0} />
        </View>
        {operations.isError && <Text style={styles.error}>{errorMessage(operations.error)}</Text>}
        {requests.isError && <Text style={styles.error}>{errorMessage(requests.error)}</Text>}
        {audit.isError && <Text style={styles.error}>{errorMessage(audit.error)}</Text>}
      </Panel>

      <View style={[styles.opsGrid, wide && styles.opsGridWide]}>
        <View style={styles.opsColumn}>
          <Panel title="Workers" subtitle="Process heartbeat and availability">
            {operations.isLoading ? <ActivityIndicator color={colors.accent} /> :
              operations.data?.workers.length ? operations.data.workers.map((worker, index) => (
                <DataRow key={worker.worker_id} last={index === (operations.data?.workers.length ?? 0) - 1}>
                  <View style={styles.workerIcon}>
                    <Ionicons name="server-outline" size={18} color={worker.online ? colors.accent : colors.muted} />
                  </View>
                  <View style={styles.rowCopy}>
                    <Text style={text.strong} numberOfLines={1}>{worker.worker_id}</Text>
                    <Text style={text.muted}>Heartbeat {whenTime(worker.last_seen_at)} · every {worker.poll_seconds}s</Text>
                  </View>
                  <Pill label={worker.online ? 'Online' : 'Offline'}
                    color={worker.online ? colors.accentDark : colors.muted}
                    bg={worker.online ? colors.accentSoft : colors.bg} />
                </DataRow>
              )) : <EmptyState message="No worker heartbeats yet." />}
          </Panel>

          <Panel title="Recent job activity" subtitle="Successful runs with no work are omitted">
            {operations.isLoading ? <ActivityIndicator color={colors.accent} /> :
              operations.data?.recent_runs.length ? operations.data.recent_runs.map((run, index) => (
                <DataRow key={run.id} last={index === (operations.data?.recent_runs.length ?? 0) - 1}>
                  <View style={[styles.activityIcon, run.status === 'failed' && styles.activityIconFailed]}>
                    <Ionicons name={run.status === 'failed' ? 'close' : 'checkmark'} size={17}
                      color={run.status === 'failed' ? colors.danger : colors.accent} />
                  </View>
                  <View style={styles.rowCopy}>
                    <Text style={text.strong}>{run.job_name.replace(/_/g, ' ')}</Text>
                    <Text style={text.muted} numberOfLines={1}>
                      {whenTime(run.completed_at)} · {run.duration_ms.toLocaleString()} ms · {run.result_count} item(s)
                    </Text>
                    {run.error_type && <Text style={styles.error}>{run.error_type}</Text>}
                  </View>
                  <Pill label={run.status} color={run.status === 'failed' ? colors.danger : colors.accentDark}
                    bg={run.status === 'failed' ? colors.dangerSoft : colors.accentSoft} />
                </DataRow>
              )) : <EmptyState message="No job activity has been recorded yet." />}
          </Panel>
        </View>

        <View style={styles.opsColumn}>
          <Panel title="Background jobs" subtitle="Latest outcome and execution time">
            {operations.isLoading ? <ActivityIndicator color={colors.accent} /> :
              operations.data?.jobs.length ? operations.data.jobs.map((job, index) => (
                <DataRow key={job.name} last={index === (operations.data?.jobs.length ?? 0) - 1}>
                  <View style={styles.activityIcon}>
                    <Ionicons name="flash-outline" size={17} color={colors.accent} />
                  </View>
                  <View style={styles.rowCopy}>
                    <Text style={text.strong}>{job.name.replace(/_/g, ' ')}</Text>
                    <Text style={text.muted} numberOfLines={1}>
                      {job.last_completed_at ? whenTime(job.last_completed_at) : 'Not run yet'}
                      {job.last_duration_ms == null ? '' : ` · ${job.last_duration_ms.toLocaleString()} ms`}
                      {job.last_result_count == null ? '' : ` · ${job.last_result_count} item(s)`}
                    </Text>
                    {job.last_error_type && <Text style={styles.error}>{job.last_error_type}</Text>}
                  </View>
                  <Pill label={job.last_status ?? 'Pending'}
                    color={job.last_status === 'failed' ? colors.danger : colors.accentDark}
                    bg={job.last_status === 'failed' ? colors.dangerSoft : colors.accentSoft} />
                </DataRow>
              )) : <EmptyState message="No job runs recorded yet." />}
          </Panel>

          <Panel title="Request logs" subtitle="Failed or slow requests only; no query strings or bodies">
            <View style={[styles.logFilters, wide && styles.logFiltersWide]}>
              <View style={styles.searchField}>
                <TextField label="Path or request ID" value={requestQuery} onChangeText={setRequestQuery}
                  autoCapitalize="none" autoCorrect={false} />
              </View>
              <View style={styles.statusField}>
                <TextField label="Status code" value={statusCode} onChangeText={setStatusCode}
                  keyboardType="number-pad" maxLength={3} />
              </View>
            </View>
            {requests.isLoading ? <ActivityIndicator color={colors.accent} /> :
              requests.data?.length ? requests.data.map((entry, index) => (
                <DataRow key={entry.id} last={index === (requests.data?.length ?? 0) - 1}>
                  <View style={[styles.activityIcon, entry.status_code >= 500 && styles.activityIconFailed]}>
                    <Ionicons name="globe-outline" size={17}
                      color={entry.status_code >= 500 ? colors.danger : colors.warn} />
                  </View>
                  <View style={styles.rowCopy}>
                    <Text style={text.strong} numberOfLines={1}>{entry.method} {entry.path}</Text>
                    <Text style={text.muted} numberOfLines={1}>
                      {whenTime(entry.occurred_at)} · {entry.duration_ms.toLocaleString()} ms · {entry.request_id}
                    </Text>
                  </View>
                  <Pill label={String(entry.status_code)}
                    color={entry.status_code >= 500 ? colors.danger : colors.warn}
                    bg={entry.status_code >= 500 ? colors.dangerSoft : colors.warnSoft} />
                </DataRow>
              )) : <EmptyState message="No matching failed or slow requests." />}
          </Panel>
        </View>
      </View>

      <Panel title="User and admin audit events" subtitle="Account, role and administrative actions">
        <TextField label="Filter by user email, action, or target" value={auditQuery} onChangeText={setAuditQuery}
          autoCapitalize="none" autoCorrect={false} />
        {audit.isLoading ? <ActivityIndicator color={colors.accent} /> :
          audit.data?.length ? audit.data.map((event, index) => (
            <DataRow key={event.id} last={index === (audit.data?.length ?? 0) - 1}>
              <View style={styles.activityIcon}>
                <Ionicons name="person-circle-outline" size={18} color={colors.accent} />
              </View>
              <View style={styles.rowCopy}>
                <Text style={text.strong}>{event.action}</Text>
                <Text style={text.muted}>{event.owner_email ?? 'System'} · {event.actor}</Text>
              </View>
              <Text style={text.muted}>{whenTime(event.created_at)}</Text>
            </DataRow>
          )) : <EmptyState message="No matching audit events." />}
        <Text style={text.muted}>Raw SQL and bind values are not collected.</Text>
      </Panel>
    </View>
  );
}

function Metric({ label, value, detail, icon, danger }: {
  label: string; value: string; detail: string; icon: React.ComponentProps<typeof Ionicons>['name']; danger?: boolean;
}) {
  return (
    <View style={styles.metric}>
      <View style={[styles.metricIcon, danger && styles.metricIconDanger]}>
        <Ionicons name={icon} size={19} color={danger ? colors.danger : colors.accent} />
      </View>
      <View style={styles.metricCopy}>
        <Text style={text.muted}>{label}</Text>
        <Text style={[text.big, danger && { color: colors.danger }]}>{value}</Text>
        <Text style={text.muted}>{detail}</Text>
      </View>
    </View>
  );
}

function DataRow({ children, last }: { children: React.ReactNode; last: boolean }) {
  return <View style={[styles.dataRow, last && styles.dataRowLast]}>{children}</View>;
}

function EmptyState({ message }: { message: string }) {
  return (
    <View style={styles.emptyState}>
      <Ionicons name="file-tray-outline" size={22} color={colors.muted} />
      <Text style={text.muted}>{message}</Text>
    </View>
  );
}

export default function AdminArea() {
  const user = useAuth((s) => s.user);
  const { wide } = useResponsive();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<string | null>(null);
  const [section, setSection] = useState<'users' | 'operations'>('users');
  const stats = useAdminStats();
  const users = useAdminUsers(q, filter);

  // The server checks the role on every admin request; this only avoids showing an empty page.
  if (!isAdmin(user)) return <Redirect href="/dashboard" />;
  const s = stats.data;

  return (
    <Screen title="Admin" subtitle={section === 'users' ? 'Users and roles' : 'System operations'} back={!wide} width="full">
      {section === 'users' && (
        <View style={styles.stats}>
          {[{ label: 'Total users', value: s?.users }, { label: 'Active this week', value: s?.active_last_7_days },
            { label: 'Administrators', value: s?.admins }, { label: 'Disabled accounts', value: s?.disabled }].map((x) => (
            <Card key={x.label} style={styles.stat}>
              <Text style={text.big}>{x.value ?? '–'}</Text>
              <Text style={text.muted}>{x.label}</Text>
            </Card>
          ))}
        </View>
      )}

      <View style={[styles.tabs, wide && styles.tabsWide]}>
        {([{ key: 'users', label: 'Users' }, { key: 'operations', label: 'Operations' }] as const).map((item) => (
          <Pressable key={item.key} accessibilityRole="button" accessibilityState={{ selected: section === item.key }}
            onPress={() => setSection(item.key)} style={[styles.tab, section === item.key && styles.tabOn]}>
            <Text style={[styles.tabText, section === item.key && styles.tabTextOn]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      {section === 'operations' ? <OperationsPanel /> : (
        <>
          <View style={[styles.toolbar, wide && { flexDirection: 'row', alignItems: 'center' }]}>
            <View style={{ flex: 1 }}>
              <TextField label="Search by name or email" value={q} onChangeText={setQ} autoCapitalize="none" autoCorrect={false} />
            </View>
            <View style={styles.roleFilters}>
              {FILTERS.map((f) => (
                <Pressable key={f.label} accessibilityRole="button" accessibilityState={{ selected: filter === f.key }}
                  onPress={() => setFilter(f.key)} style={[styles.chip, filter === f.key && styles.chipOn]}>
                  <Text style={[styles.chipText, filter === f.key && { color: '#fff' }]}>{f.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <SectionTitle>{users.data ? `${users.data.total} ${users.data.total === 1 ? 'user' : 'users'}` : 'Users'}</SectionTitle>
          {users.isLoading ? (
            <ActivityIndicator color={colors.accent} />
          ) : users.isError ? (
            <Text style={styles.error}>{errorMessage(users.error)}</Text>
          ) : (
            wide ? <AdminTable users={users.data?.users ?? []} me={user?.id} /> : (
              <View style={styles.grid}>
                {users.data?.users.map((u) => <UserCard key={u.id} u={u} me={user?.id} wide={wide} />)}
              </View>
            )
          )}
          <Text style={text.muted}>Role and account changes are recorded in the audit log. You can’t remove your own admin role, and there’s always at least one admin.</Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexGrow: 1, flexBasis: 140, padding: 14, gap: 2 },
  toolbar: { gap: 10 },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: colors.bg, gap: 4 },
  tabsWide: { alignSelf: 'flex-start', minWidth: 320 },
  tab: { flex: 1, minHeight: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  tabOn: { backgroundColor: colors.surface, ...{ elevation: 1 } },
  tabText: { fontSize: 14, fontWeight: '600', color: colors.muted },
  tabTextOn: { color: colors.fg },
  roleFilters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  operations: { gap: 18 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metric: { flex: 1, flexBasis: 190, minWidth: 165, minHeight: 110, padding: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.65)', flexDirection: 'row', gap: 12 },
  metricIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentSoft },
  metricIconDanger: { backgroundColor: colors.dangerSoft },
  metricCopy: { flex: 1, gap: 2 },
  opsGrid: { gap: 18 },
  opsGridWide: { flexDirection: 'row', alignItems: 'flex-start' },
  opsColumn: { flex: 1, minWidth: 0, gap: 18 },
  dataRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  dataRowLast: { borderBottomWidth: 0, paddingBottom: 0 },
  rowCopy: { flex: 1, minWidth: 0, gap: 3 },
  workerIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  activityIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  activityIconFailed: { backgroundColor: colors.dangerSoft },
  emptyState: { minHeight: 88, alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14 },
  logFilters: { gap: 8 },
  logFiltersWide: { flexDirection: 'row', alignItems: 'flex-end' },
  searchField: { flex: 1, minWidth: 0 },
  statusField: { width: 120 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 99, justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.fg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  userCard: { padding: 14, gap: 10, width: '100%' },
  userTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  action: { minHeight: 40, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: colors.line, justifyContent: 'center' },
  actionText: { fontSize: 14, fontWeight: '600', color: colors.fg },
  error: { color: colors.danger, fontSize: 13 },
});
