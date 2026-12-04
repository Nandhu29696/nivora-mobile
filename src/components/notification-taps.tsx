import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';

import { openLink } from '@/core/links';

/**
 * Phone app: tapping a push notification opens what it is about (its `url`: an app page or an
 * article). Also covers the app being started by the tap. The website handles clicks in
 * public/sw.js instead (see notification-taps.web.tsx).
 */
export function NotificationTaps() {
  const response = Notifications.useLastNotificationResponse();
  const [handled] = useState(() => new Set<string>());
  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const id = response.notification.request.identifier;
    if (handled.has(id)) return;
    handled.add(id);
    const url = response.notification.request.content.data?.url;
    openLink(typeof url === 'string' ? url : null);
  }, [response, handled]);
  return null;
}
