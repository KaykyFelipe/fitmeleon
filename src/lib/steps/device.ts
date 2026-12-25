import { Platform } from 'react-native';

import type { StepSource } from './types';

/** Os nomes de verdade em cada celular. No navegador não há nenhum dos dois. */
export const IOS = Platform.OS === 'ios';
export const SOURCE = IOS ? 'Apple Saúde' : Platform.OS === 'android' ? 'Health Connect' : 'app de saúde do celular';
export const PHONE = IOS ? 'contador do iPhone' : 'contador do celular';

/**
 * Qual tela abrir primeiro. Só do Android 14 em diante o Health Connect conta os passos do aparelho; antes disso,
 * quem os leva para lá é o Samsung Health. Nas outras marcas, o contador do próprio celular vem na frente.
 */
export const FIRST: StepSource[] =
  Platform.OS === 'android' && Platform.Version < 34 && Platform.constants.Brand.toLowerCase() !== 'samsung' ? ['phone', 'health'] : ['health', 'phone'];
