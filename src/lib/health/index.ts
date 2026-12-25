import type { HealthService } from './types';

/** No navegador não existe saúde do celular. As versões do iPhone e do Android ficam em index.ios.ts e index.android.ts. */
export const health: HealthService = {
  source: null,
  availability: async () => 'unavailable',
  requestAccess: async () => [],
  readSteps: async () => null,
  readWorkouts: async () => [],
  open: async () => {},
  readRecentRuns: async () => [],
  requestRoute: async () => [],
};

export type * from './types';
