import { Linking } from 'react-native';

import { Bullets, H1, H2, Notice, P, PublicPage } from '@/components/public-shell';
import { Button } from '@/components/ui';

// Set EXPO_PUBLIC_CONTACT_EMAIL in mobile/.env (or as an EAS / build variable) before launch.
const CONTACT = process.env.EXPO_PUBLIC_CONTACT_EMAIL ?? '';

export default function Contact() {
  return (
    <PublicPage title="Contact" description="How to reach the Personal AI Agent team.">
      <H1>Contact</H1>
      {CONTACT ? (
        <>
          <P>Questions, feedback or a problem with your account? Email us and we’ll get back to you.</P>
          <Button label={`Email ${CONTACT}`} icon="mail-outline" onPress={() => Linking.openURL(`mailto:${CONTACT}`)} />
        </>
      ) : (
        <Notice>No contact address is set yet. Set EXPO_PUBLIC_CONTACT_EMAIL before launch.</Notice>
      )}
      <H2>Quick help</H2>
      <Bullets items={[
        'Forgot which email you used? Try signing in with Google, or create an account with your usual address.',
        'To export or delete your data: Settings › Account.',
        'Alerts not arriving? Check Alerts › channels and quiet hours.',
      ]} />
    </PublicPage>
  );
}
