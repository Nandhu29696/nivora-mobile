/** Status lines shown on the dashboard until each agent's live data has loaded. */
import type { AgentKey } from './theme';

type Status = { line: string; badge: string; tone: 'ok' | 'warn' | 'danger' };
const loading: Status = { line: 'Loading…', badge: 'Active', tone: 'ok' };

export const agentStatus: Record<AgentKey, Status> = {
  task: loading, notification: loading, weather: loading, email: loading, news: loading, travel: loading, health: loading,
};
