import type { SamsungHealth } from './types';

/** Só existe no Android: a versão de lá fica em samsung.android.ts. */
export const samsung: SamsungHealth = { installed: () => false, open: () => {} };
