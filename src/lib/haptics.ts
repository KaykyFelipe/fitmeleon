import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Vibrar é um extra: aparelho sem motor, ou com ele desligado, não pode atrapalhar o app. */
const play = (run: () => Promise<void>) => {
  if (Platform.OS !== 'web') run().catch(() => {});
};

const android = (type: Haptics.AndroidHaptics) => () => Haptics.performAndroidHapticsAsync(type);
const isAndroid = Platform.OS === 'android';

/** As três vibrações do app. Nenhuma outra. */
export const haptic = {
  /** Tocar em pasta, cartão e botão principal. */
  tap: () => play(isAndroid ? android(Haptics.AndroidHaptics.Context_Click) : () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Andar na régua, trocar de aba, mudar uma chave. */
  select: () => play(isAndroid ? android(Haptics.AndroidHaptics.Clock_Tick) : Haptics.selectionAsync),
  /** Fechar série, bater meta, ganhar medalha. */
  success: () => play(isAndroid ? android(Haptics.AndroidHaptics.Confirm) : () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
