import { router } from 'expo-router';
import { View } from 'react-native';

import { Bullets, H1, H2, P, PublicPage } from '@/components/public-shell';
import { Button } from '@/components/ui';

export default function About() {
  return (
    <PublicPage title="About" description="Seven AI assistants for your tasks, alerts, weather, email, news, trips and health, that ask before acting.">
      <H1>About Personal AI Agent</H1>
      <P>
        Personal AI Agent brings seven assistants together in one calm place: tasks and reminders, alerts, weather, email,
        news, travel and health. A morning brief pulls them together, and standing rules keep an eye on what matters to you.
      </P>

      <H2>Built around your approval</H2>
      <Bullets items={[
        'Assistants read and suggest. Saving, scheduling or drafting anything waits for your OK.',
        'It never sends email, books travel or makes payments.',
        'You can see, export or delete your data at any time.',
      ]} />

      <H2>Where it works</H2>
      <P>On the web, and as an app for Android (iOS to follow). Your account is the same everywhere.</P>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
        <Button label="Create an account" onPress={() => router.push({ pathname: '/login', params: { mode: 'register' } })} />
        <Button label="Sign in" variant="secondary" onPress={() => router.push('/login')} />
      </View>
    </PublicPage>
  );
}
