import { Platform } from 'react-native';

import type { StepSource } from './types';

export const IOS = Platform.OS === 'ios';
/** No Android, o app não lê nenhum app de saúde: os passos vêm só do contador do celular, e ninguém é convidado a conectar calorias. */
export const HEALTH_APP = Platform.OS !== 'android';
/** Os nomes de verdade em cada celular. No navegador não há nenhum dos dois. */
export const SOURCE = IOS ? 'Apple Saúde' : 'app de saúde do celular';
export const PHONE = IOS ? 'contador do iPhone' : 'contador do celular';

/** Qual tela abrir primeiro. */
export const FIRST: StepSource[] = HEALTH_APP ? ['health', 'phone'] : ['phone'];
