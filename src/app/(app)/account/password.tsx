import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PasswordField } from '@/components/fields';
import { Button, Card, Screen, text } from '@/components/ui';
import { errorMessage } from '@/core/api';
import { useChangePassword } from '@/core/queries';
import { colors } from '@/core/theme';

export default function ChangePassword() {
  const change = useChangePassword();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const mismatch = repeat.length > 0 && next !== repeat;
  const canSave = current.length > 0 && next.length >= 10 && next === repeat && !change.isPending;

  const save = () => {
    if (!canSave) return;
    change.mutate({ current_password: current, new_password: next });
  };

  if (change.isSuccess) {
    return (
      <Screen width="form" title="Change password" back>
        <Card style={{ padding: 16, gap: 10 }}>
          <Text style={text.strong} accessibilityRole="alert">Password changed</Text>
          <Text style={text.body}>You’re still signed in here. Every other device has been signed out.</Text>
          <Button label="Done" onPress={() => router.back()} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen width="form" title="Change password" back>
      <Card style={{ padding: 14, gap: 10 }}>
        <PasswordField label="Current password" value={current} onChangeText={setCurrent} />
        <PasswordField label="New password" value={next} onChangeText={setNext} isNew />
        <PasswordField label="Repeat new password" value={repeat} onChangeText={setRepeat} isNew onSubmitEditing={save} />
        <Text style={text.muted}>At least 10 characters, mixing letters with numbers or symbols.</Text>
        {mismatch && <Text style={styles.error}>The new passwords don’t match.</Text>}
        {change.isError && <Text style={styles.error} accessibilityRole="alert">{errorMessage(change.error)}</Text>}
      </Card>
      <View style={{ flexDirection: 'row' }}>
        <Button label={change.isPending ? 'Saving…' : 'Change password'} disabled={!canSave} onPress={save} />
      </View>
      <Text style={text.muted}>Changing your password signs out every other device.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, fontSize: 13 },
});
