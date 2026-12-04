import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors } from '@/core/theme';

export function TextField(props: TextInputProps & { label: string }) {
  const { label, style, ...rest } = props;
  return <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={colors.muted} {...rest} style={[styles.input, style]} />;
}

export function PasswordField({ label, value, onChangeText, isNew, onSubmitEditing }: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  isNew?: boolean;
  onSubmitEditing?: () => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <View>
      <TextField label={label} value={value} onChangeText={onChangeText} secureTextEntry={!show}
        autoCapitalize="none" autoCorrect={false} onSubmitEditing={onSubmitEditing}
        autoComplete={isNew ? 'new-password' : 'current-password'} textContentType={isNew ? 'newPassword' : 'password'}
        style={{ paddingRight: 52 }} />
      <Pressable accessibilityRole="button" accessibilityLabel={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        onPress={() => setShow((v) => !v)} style={styles.eye}>
        <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 50, borderRadius: 12, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, fontSize: 15, color: colors.fg, backgroundColor: colors.surface },
  eye: { position: 'absolute', right: 4, top: 3, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
