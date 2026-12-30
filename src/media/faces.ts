import { Anton_400Regular } from '@expo-google-fonts/anton/400Regular';
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue/400Regular';
import { Pacifico_400Regular } from '@expo-google-fonts/pacifico/400Regular';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';

import { fontAssets } from '@/theme';
import type { FontId } from './edit';

/** As letras que só o editor usa: carregam quando ele abre. */
export const EXTRA_FACES = { Anton_400Regular, BebasNeue_400Regular, PlayfairDisplay_700Bold, Pacifico_400Regular };
const { SpaceGrotesk_700Bold, CaveatBrush_400Regular } = fontAssets;

/** Cada letra pelo nome dela, como o Skia pede. */
export const FACES: Record<FontId, number[]> = {
  SpaceGrotesk_700Bold: [SpaceGrotesk_700Bold], Anton_400Regular: [Anton_400Regular], BebasNeue_400Regular: [BebasNeue_400Regular],
  PlayfairDisplay_700Bold: [PlayfairDisplay_700Bold], Pacifico_400Regular: [Pacifico_400Regular], CaveatBrush_400Regular: [CaveatBrush_400Regular],
};
export const FACE_NAMES: { id: FontId; label: string }[] = [
  { id: 'SpaceGrotesk_700Bold', label: 'Moderna' },
  { id: 'Anton_400Regular', label: 'Forte' },
  { id: 'BebasNeue_400Regular', label: 'Cartaz' },
  { id: 'PlayfairDisplay_700Bold', label: 'Clássica' },
  { id: 'Pacifico_400Regular', label: 'Cursiva' },
  { id: 'CaveatBrush_400Regular', label: 'Pincel' },
];
