import { useQuery } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';

import { AgentGrid, useAgentStatus } from '@/components/agent-grid';
import { StatTile } from '@/components/stat-tile';
import { Button, Screen, go, text } from '@/components/ui';
import { api } from '@/core/api';
import { useApprovals } from '@/core/queries';
import { useResponsive } from '@/core/responsive';
import { colors, type AgentKey } from '@/core/theme';

type AgentInfo = { name: AgentKey; title: string; phase: number; max_autonomy: string };

/** All seven agents and what each is doing right now. */
export default function Agents() {
  const { web } = useResponsive();
  // Live from the backend: which agents exist and which phase each ships in.
  const agents = useQuery({
    queryKey: ['agents'],
    queryFn: async () => (await api.get<AgentInfo[]>('/api/v1/agents')).data,
  });
  const approvals = useApprovals();
  const { alertsToday } = useAgentStatus();

  return (
    <Screen subtitle="Your team" title="Agents" back={!web}>
      <View style={styles.stats}>
        <StatTile label="Need your OK" value={approvals.data?.length} icon="shield-checkmark-outline" tone="warn" onPress={go('/approvals')} />
        <StatTile label="Alerts today" value={alertsToday} icon="notifications-outline" onPress={go('/alerts')} />
        <StatTile label="Agents on" value={agents.data ? `${agents.data.length}/6` : undefined} icon="sparkles-outline" />
      </View>

      {agents.isError && (
        <Text style={[text.muted, { color: colors.danger }]}>
          Couldn’t load agents from the server. Showing sample status.
        </Text>
      )}

      <AgentGrid phase={(key) => agents.data?.find((a) => a.name === key)?.phase} />

      <View style={{ flexDirection: 'row' }}>
        <Button label="Back to the dashboard" icon="arrow-back" variant="secondary" onPress={go('/dashboard')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
