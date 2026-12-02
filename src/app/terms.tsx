import { Bullets, H1, H2, Notice, P, PublicPage, Small } from '@/components/public-shell';

export default function Terms() {
  return (
    <PublicPage title="Terms of use" description="The terms for using Personal AI Agent.">
      <H1>Terms of use</H1>
      <Notice>Draft for review. Have these terms checked by someone qualified and fill in the items in [square brackets] before launch.</Notice>

      <H2>The service</H2>
      <P>
        Personal AI Agent helps you organise tasks, alerts, weather, email, news and trips. Its assistants suggest and draft;
        anything that changes your data or reaches someone else waits for your approval.
      </P>

      <H2>Your account</H2>
      <Bullets items={[
        'Keep your password safe, and tell us if you think someone else used your account.',
        'You’re responsible for what happens under your account.',
        'You can delete your account at any time from Settings › Account.',
      ]} />

      <H2>Things to know</H2>
      <Bullets items={[
        'Forecasts, budget estimates, summaries and drafts can be wrong. Check anything important before you rely on it.',
        'Personal AI Agent never sends email, books travel or makes payments for you. Bookings happen on the provider’s site.',
        'Connected services (Google, WhatsApp) have their own terms.',
      ]} />

      <H2>Acceptable use</H2>
      <P>Don’t use the service to break the law, to harm others, or to try to get around its security or limits.</P>

      <H2>Changes and contact</H2>
      <P>
        We may update these terms and will tell you in the app about significant changes. These terms are governed by the
        laws of [jurisdiction]. Questions: [contact email].
      </P>
      <Small>Last updated: [date]</Small>
    </PublicPage>
  );
}
