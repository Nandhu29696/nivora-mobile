import { router } from 'expo-router';
import { View } from 'react-native';

import { H1, P, PublicPage } from '@/components/public-shell';
import { Button } from '@/components/ui';
import { useAuth } from '@/core/auth-store';

export default function NotFound() {
  const signedIn = useAuth((s) => s.status === 'signedIn');
  return (
    <PublicPage title="Page not found" description="This page doesn't exist.">
      <H1>Page not found</H1>
      <P>The page you’re looking for doesn’t exist or has moved.</P>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label={signedIn ? 'Go to Home' : 'Go to the home page'} icon="home-outline"
          onPress={() => router.replace(signedIn ? '/dashboard' : '/')} />
      </View>
    </PublicPage>
  );
}
