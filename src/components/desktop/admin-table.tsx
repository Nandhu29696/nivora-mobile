import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/profile-menu';
import { Card, Chip, Pill, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import { useChangeRole, useChangeStatus, type AdminUser } from '@/core/queries';
import { colors } from '@/core/theme';

/** Desktop web: users as a sortable, paged table. Phones use the cards in app/(app)/admin.tsx. */

type SortKey = 'name' | 'created_at' | 'last_login_at';
const PAGE = 20;
const METHOD: Record<string, string> = { password: 'Password', google: 'Google', dev: 'Dev' };
const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never';
const name = (u: AdminUser) => (u.display_name ?? u.email.split('@')[0]).toLowerCase();

function confirmWeb(message: string) {
  return !!globalThis.confirm?.(message);
}

function UserRow({ u, me }: { u: AdminUser; me: string | undefined }) {
  const role = useChangeRole();
  const status = useChangeStatus();
  const admin = u.roles.includes('admin');
  const self = u.id === me;
  const busy = role.isPending || status.isPending;
  const error = role.error ?? status.error;
  return (
    <View style={styles.rowWrap}>
      <View style={styles.tr}>
        <View style={[styles.colUser, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
          <Avatar user={{ ...u, avatar_url: null, email_verified: false }} size={34} />
          <View style={{ flex: 1 }}>
            <Text style={text.strong} numberOfLines={1}>{u.display_name ?? u.email.split('@')[0]}{self ? ' (you)' : ''}</Text>
            <Text style={text.muted} numberOfLines={1}>{u.email}</Text>
          </View>
        </View>
        <View style={[styles.colRoles, { flexDirection: 'row', gap: 6 }]}>
          {admin && <Pill label="Admin" color={colors.warn} bg={colors.warnSoft} />}
          <Pill label="Member" color={colors.accentDark} bg={colors.accentSoft} />
        </View>
        <View style={styles.colStatus}>
          {u.status === 'active'
            ? <Pill label="Active" color={colors.accentDark} bg={colors.accentSoft} />
            : <Pill label="Disabled" color={colors.danger} bg={colors.dangerSoft} />}
        </View>
        <Text style={[styles.cell, styles.colMethod]} numberOfLines={1}>{u.sign_in_methods.map((m) => METHOD[m] ?? m).join(', ') || '—'}</Text>
        <Text style={[styles.cell, styles.colDate]}>{when(u.created_at)}</Text>
        <Text style={[styles.cell, styles.colDate]}>{when(u.last_login_at)}</Text>
        <View style={[styles.colActions, { flexDirection: 'row', gap: 6, justifyContent: 'flex-end' }]}>
          {!self && (
            <>
              <Chip label={admin ? 'Remove admin' : 'Make admin'} disabled={busy}
                onPress={() => confirmWeb(`${admin ? 'Remove admin role from' : 'Make admin:'} ${u.email}?`)
                  && role.mutate({ id: u.id, role: 'admin', grant: !admin })} />
              <Chip label={u.status === 'active' ? 'Disable' : 'Enable'} tone={u.status === 'active' ? 'danger' : 'accent'} disabled={busy}
                onPress={() => confirmWeb(u.status === 'active'
                  ? `Disable ${u.email}? They are signed out everywhere and can't sign in until enabled.`
                  : `Enable ${u.email}?`)
                  && status.mutate({ id: u.id, status: u.status === 'active' ? 'disabled' : 'active' })} />
            </>
          )}
        </View>
      </View>
      {error && <Text style={styles.error}>{errorMessage(error)}</Text>}
    </View>
  );
}

type Sort = { key: SortKey; asc: boolean };

function Head({ label, k, style, sort, onSort }: { label: string; k?: SortKey; style: object; sort: Sort; onSort: (k: SortKey) => void }) {
  return (
    <Pressable accessibilityRole={k ? 'button' : undefined} disabled={!k} onPress={() => k && onSort(k)}
      style={[style, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
      <Text style={styles.th}>{label}</Text>
      {k && sort.key === k && <Ionicons name={sort.asc ? 'arrow-up' : 'arrow-down'} size={12} color={colors.muted} />}
    </Pressable>
  );
}

export function AdminTable({ users, me }: { users: AdminUser[]; me: string | undefined }) {
  const [sort, setSort] = useState<Sort>({ key: 'created_at', asc: false });
  const [page, setPage] = useState(0);
  const sorted = useMemo(() => [...users].sort((a, b) => {
    const av = sort.key === 'name' ? name(a) : a[sort.key] ?? '';
    const bv = sort.key === 'name' ? name(b) : b[sort.key] ?? '';
    return (av < bv ? -1 : av > bv ? 1 : 0) * (sort.asc ? 1 : -1);
  }), [users, sort]);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
  const current = Math.min(page, pages - 1);
  const shown = sorted.slice(current * PAGE, current * PAGE + PAGE);

  const onSort = (k: SortKey) => setSort((cur) => ({ key: k, asc: cur.key === k ? !cur.asc : k === 'name' }));

  return (
    <Card>
      <View style={[styles.tr, styles.thead]}>
        <Head sort={sort} onSort={onSort} label="User" k="name" style={styles.colUser} />
        <Head sort={sort} onSort={onSort} label="Roles" style={styles.colRoles} />
        <Head sort={sort} onSort={onSort} label="Status" style={styles.colStatus} />
        <Head sort={sort} onSort={onSort} label="Sign-in" style={styles.colMethod} />
        <Head sort={sort} onSort={onSort} label="Joined" k="created_at" style={styles.colDate} />
        <Head sort={sort} onSort={onSort} label="Last sign-in" k="last_login_at" style={styles.colDate} />
        <View style={styles.colActions} />
      </View>
      {shown.length ? shown.map((u) => <UserRow key={u.id} u={u} me={me} />) : (
        <View style={{ padding: 28, alignItems: 'center' }}><Text style={text.muted}>No users match.</Text></View>
      )}
      {pages > 1 && (
        <View style={styles.pager}>
          <Text style={text.muted}>Page {current + 1} of {pages}</Text>
          <Chip label="Previous" icon="chevron-back" disabled={current === 0} onPress={() => setPage(current - 1)} />
          <Chip label="Next" icon="chevron-forward" disabled={current >= pages - 1} onPress={() => setPage(current + 1)} />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  rowWrap: { borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  tr: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  thead: { backgroundColor: 'rgba(242,244,249,0.6)', borderBottomWidth: 1, borderBottomColor: colors.lineSoft, paddingVertical: 10 },
  th: { fontSize: 12, fontWeight: '600', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  cell: { fontSize: 14, color: colors.body },
  colUser: { flex: 1, minWidth: 200 },
  colRoles: { width: 150 },
  colStatus: { width: 90 },
  colMethod: { width: 90 },
  colDate: { width: 110 },
  colActions: { width: 230 },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10, padding: 12 },
  error: { color: colors.danger, fontSize: 13, paddingHorizontal: 16, paddingBottom: 10 },
});
