import { AndroidImportance, requestPermissionsAsync, setNotificationChannelAsync } from 'expo-notifications';
import { Platform } from 'react-native';

export const canNotify = true;

/** Abre o pedido de permissão do sistema e diz se a pessoa aceitou. */
export async function askNotifications(): Promise<boolean> {
  // No Android 13 ou mais novo, o pedido só aparece depois que existe um canal.
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync('lembretes', { name: 'Lembretes', importance: AndroidImportance.DEFAULT });
  }
  const { granted } = await requestPermissionsAsync();
  return granted;
}
