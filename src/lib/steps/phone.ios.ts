import { Pedometer } from 'expo-sensors';

import type { PhoneCounter } from './types';

/** O iPhone conta os passos sozinho, o dia todo, e guarda sete dias. Não depende da assinatura do app nem do Apple Saúde. */
export const phone: PhoneCounter = {
  days: 7,
  available: () => Pedometer.isAvailableAsync(),
  start: async () => (await Pedometer.requestPermissionsAsync()).granted,
  renew: async () => {},
  read: async (from, to) => (await Pedometer.getStepCountAsync(from, to)).steps,
  stop: async () => {},
};
