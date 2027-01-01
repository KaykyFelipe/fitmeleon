import { requireOptionalNativeModule } from 'expo';
import { Pedometer } from 'expo-sensors';
import { PermissionsAndroid, Platform } from 'react-native';

import type { PhoneCounter } from './types';

/** Módulo próprio, em modules/step-recorder: o contador dos Serviços do Google, que funciona em qualquer marca e com o app fechado. */
type StepRecorder = {
  isAvailable(): boolean;
  start(): Promise<void>;
  stop(): Promise<void>;
  read(from: number, to: number): Promise<number | null>;
};
const recorder = requireOptionalNativeModule<StepRecorder>('StepRecorder');

/** Só conta daqui para a frente: antes de ligar, não há registro. */
export const phone: PhoneCounter = {
  days: 10,
  available: async () => recorder?.isAvailable() ?? false,
  // Até o Android 9, a permissão vem com a instalação.
  allow: async () =>
    Number(Platform.Version) < 29 || (await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION)) === PermissionsAndroid.RESULTS.GRANTED,
  count: async () => recorder?.start(),
  read: async (from, to) => recorder?.read(from.getTime(), to.getTime()) ?? null,
  stop: async () => recorder?.stop(),
  // O registro dos Serviços do Google chega atrasado. O sensor avisa na hora, e os passos dele completam o número.
  watch: (onStep) => {
    let last: number | null = null;
    let more = 0;
    const steps = Pedometer.watchStepCount(({ steps: n }) => {
      // O primeiro aviso é só o ponto de partida. Ao voltar para o app, a contagem do sensor recomeça.
      if (last !== null && n > last) more += n - last;
      last = n;
      onStep(more);
    });
    return () => steps.remove();
  },
};
