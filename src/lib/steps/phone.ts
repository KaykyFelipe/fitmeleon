import type { PhoneCounter } from './types';

/** O navegador não conta passos. As versões do iPhone e do Android ficam em phone.ios.ts e phone.android.ts. */
export const phone: PhoneCounter = {
  days: 0,
  available: async () => false,
  start: async () => false,
  renew: async () => {},
  read: async () => null,
  stop: async () => {},
};
