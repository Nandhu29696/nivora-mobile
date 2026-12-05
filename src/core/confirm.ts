import { Alert, Platform } from 'react-native';

/** Ask before something that can't be undone. Alert.alert does nothing in a browser, so the
 * website uses the browser's own confirm box instead. */
export function confirmAction(title: string, message: string, yesLabel: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: yesLabel, style: 'destructive', onPress: onYes }]);
}
