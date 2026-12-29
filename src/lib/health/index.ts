import type { HealthService } from './types';

/** No Android, o app não lê nenhum app de saúde, e no navegador não existe um. A versão do iPhone fica em index.ios.ts. */
export const health: HealthService = {
  source: null,
  availability: async () => 'unavailable',
  requestAccess: async () => [],
  readSteps: async () => null,
  readWorkouts: async () => [],
  open: async () => {},
  readRecentRuns: async () => [],
};

export type * from './types';
