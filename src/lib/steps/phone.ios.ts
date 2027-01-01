import { Pedometer } from 'expo-sensors';

import type { PhoneCounter } from './types';

/** O iPhone conta os passos sozinho, o dia todo, e guarda sete dias. Não depende da assinatura do app nem do Apple Saúde. */
export const phone: PhoneCounter = {
  days: 7,
  available: () => Pedometer.isAvailableAsync(),
  allow: async () => (await Pedometer.requestPermissionsAsync()).granted,
  count: async () => {},
  read: async (from, to) => (await Pedometer.getStepCountAsync(from, to)).steps,
  stop: async () => {},
  watch: (onStep) => {
    const steps = Pedometer.watchStepCount(() => onStep(null));
    return () => steps.remove();
  },
};
