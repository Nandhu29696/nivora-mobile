import { useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';

import { returnOutcome } from '@/core/connect';
import { toast } from '@/core/toast';

/**
 * Where Google connections come back to. On the web the whole page goes to Google and back,
 * so this reads the result (`?status=connected|cancelled|error&reason=…&service=…`) and shows it.
 * On phones the auth browser session normally consumes the link; if the OS opens it as a deep
 * link instead, this does the same.
 */
export default function IntegrationsReturn() {
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ status?: string; reason?: string; service?: string }>();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const refresh = () => Promise.all(['integrations', 'agenda', 'email'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
    const service = params.service === 'gmail' || params.service === 'calendar' ? params.service : null;
    if (!service || !params.status) {
      refresh();
      return;
    }
    Promise.resolve(returnOutcome(service, params)).then((o) => {
      (o.ok ? toast.success : toast.error)(o.message);
      refresh();
    });
  }, [qc, params]);
  return <Redirect href="/settings?section=connections" />;
}
