import { Redirect } from 'expo-router';

/** The old home address; the dashboard replaced it. */
export default function TodayRedirect() {
  return <Redirect href="/dashboard" />;
}
