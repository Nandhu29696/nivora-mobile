import { useQueryClient } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { useEffect } from 'react';

/**
 * Landing route for personalaiagent://integrations. The auth browser session normally consumes this
 * link, but if the OS opens it as a deep link instead, refresh and go to Settings.
 */
export default function IntegrationsReturn() {
  const qc = useQueryClient();
  useEffect(() => {
    qc.invalidateQueries({ queryKey: ['integrations'] });
    qc.invalidateQueries({ queryKey: ['agenda'] });
  }, [qc]);
  return <Redirect href="/settings" />;
}
