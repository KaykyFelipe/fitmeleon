import { CaveatBrush_400Regular } from '@expo-google-fonts/caveat-brush';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';

/** Space Grotesk em títulos e números, Inter no resto. A escrita à mão aparece só no onboarding e nos carimbos de conquista. */
export const fontAssets = {
  CaveatBrush_400Regular,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
};

export const fonts = {
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  title: 'SpaceGrotesk_700Bold',
  titleMedium: 'SpaceGrotesk_600SemiBold',
  number: 'SpaceGrotesk_500Medium',
  /** Escrita à mão: onboarding, carimbos de conquista e o recorde no treino ao vivo. */
  handwriting: 'CaveatBrush_400Regular',
} as const;
