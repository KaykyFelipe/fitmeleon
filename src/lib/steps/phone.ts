import type { PhoneCounter } from './types';

/** O navegador não conta passos. As versões do iPhone e do Android ficam em phone.ios.ts e phone.android.ts. */
export const phone: PhoneCounter = {
  days: 0,
  available: async () => false,
  allow: async () => false,
  count: async () => {},
  read: async () => null,
  stop: async () => {},
  watch: () => () => {},
};
