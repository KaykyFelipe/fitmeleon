import { requireOptionalNativeModule } from 'expo';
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

/** Até o Android 9, a permissão vem com a instalação. */
const allowed = async () =>
  Number(Platform.Version) < 29 || (await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION)) === PermissionsAndroid.RESULTS.GRANTED;

/** Só conta daqui para a frente: antes de ligar, não há registro. */
export const phone: PhoneCounter = {
  days: 10,
  available: async () => recorder?.isAvailable() ?? false,
  start: async () => {
    if (!recorder || !(await allowed())) return false;
    await recorder.start();
    return true;
  },
  renew: async () => recorder?.start(),
  read: async (from, to) => recorder?.read(from.getTime(), to.getTime()) ?? null,
  stop: async () => recorder?.stop(),
};
