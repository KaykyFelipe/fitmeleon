import {
  aggregateRecord,
  ExerciseType,
  getSdkStatus,
  initialize,
  openHealthConnectSettings,
  readRecords,
  requestExerciseRoute,
  requestPermission,
  SdkAvailabilityStatus,
  type Permission,
} from 'react-native-health-connect';

import type { HealthNeed, HealthService, ImportedRun, RouteStatus } from './types';

const RUN_TYPES: number[] = [ExerciseType.RUNNING, ExerciseType.RUNNING_TREADMILL];

const READ_TYPES = {
  steps: ['Steps'],
  calories: ['ExerciseSession', 'TotalCaloriesBurned'],
  workouts: ['ExerciseSession', 'Distance', 'TotalCaloriesBurned'],
} as const satisfies Record<HealthNeed, readonly Permission['recordType'][]>;

let initialized = false;
async function ensureInitialized() {
  if (!initialized) initialized = await initialize();
  return initialized;
}

export const health: HealthService = {
  source: 'health_connect',

  availability: async () => {
    const status = await getSdkStatus();
    if (status === SdkAvailabilityStatus.SDK_AVAILABLE) return 'available';
    if (status === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return 'needs_update';
    return 'unavailable';
  },

  requestAccess: async (needs) => {
    if (!(await ensureInitialized())) return [];
    const types = [...new Set(needs.flatMap((n) => [...READ_TYPES[n]]))];
    const granted = await requestPermission(types.map((recordType) => ({ accessType: 'read' as const, recordType })));
    const has = (type: string) => granted.some((p) => 'recordType' in p && p.recordType === type);
    // Na corrida, distância e calorias são um extra: basta o treino.
    return needs.filter((n) => (n === 'workouts' ? has('ExerciseSession') : READ_TYPES[n].every(has)));
  },

  // A soma do Health Connect junta o Samsung Health, o relógio e o contador do Android 14 sem repetir nenhum passo.
  readSteps: async (from, to) => {
    if (!(await ensureInitialized())) return null;
    const { COUNT_TOTAL, dataOrigins } = await aggregateRecord({
      recordType: 'Steps',
      timeRangeFilter: { operator: 'between', startTime: from.toISOString(), endTime: to.toISOString() },
    });
    return dataOrigins.length > 0 ? COUNT_TOTAL : null;
  },

  readWorkouts: async (from, to) => {
    if (!(await ensureInitialized())) return [];
    const { records } = await readRecords('ExerciseSession', { timeRangeFilter: { operator: 'between', startTime: from.toISOString(), endTime: to.toISOString() } });
    const workouts = await Promise.all(
      records.map(async ({ startTime, endTime, metadata }) => {
        const origin = metadata?.dataOrigin;
        const total = await aggregateRecord({
          recordType: 'TotalCaloriesBurned',
          timeRangeFilter: { operator: 'between', startTime, endTime },
          ...(origin && { dataOriginFilter: [origin] }),
        }).catch(() => null);
        const calories = total && total.dataOrigins.length > 0 ? total.ENERGY_TOTAL.inKilocalories : 0;
        return { startAt: new Date(startTime), durationS: (Date.parse(endTime) - Date.parse(startTime)) / 1000, calories };
      }),
    );
    return workouts.filter((w) => w.calories > 0);
  },

  open: async () => openHealthConnectSettings(),

  // Sem permissão extra, o Health Connect só entrega os últimos 30 dias.
  readRecentRuns: async (days) => {
    if (!(await ensureInitialized())) return [];
    const startTime = new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
    const endTime = new Date().toISOString();

    const { records } = await readRecords('ExerciseSession', {
      timeRangeFilter: { operator: 'between', startTime, endTime },
    });

    const runs: ImportedRun[] = [];
    for (const session of records.filter((r) => RUN_TYPES.includes(r.exerciseType))) {
      const range = { operator: 'between' as const, startTime: session.startTime, endTime: session.endTime };
      const [distance, calories] = await Promise.all([
        readRecords('Distance', { timeRangeFilter: range }).catch(() => ({ records: [] })),
        readRecords('TotalCaloriesBurned', { timeRangeFilter: range }).catch(() => ({ records: [] })),
      ]);
      const distanceM = distance.records.reduce((sum, r) => sum + r.distance.inMeters, 0);
      const kcal = calories.records.reduce((sum, r) => sum + r.energy.inKilocalories, 0);

      const routeResult = session.exerciseRoute;
      const routeStatus: RouteStatus =
        routeResult?.type === 'DATA' ? 'data' : routeResult?.type === 'CONSENT_REQUIRED' ? 'consent_required' : 'none';

      runs.push({
        source: 'health_connect',
        externalId: session.metadata?.id ?? `${session.startTime}`,
        recordedBy: session.metadata?.dataOrigin ?? null,
        startAt: new Date(session.startTime),
        durationS: (Date.parse(session.endTime) - Date.parse(session.startTime)) / 1000,
        distanceM: distanceM > 0 ? distanceM : null,
        calories: kcal > 0 ? kcal : null,
        route: routeStatus === 'data' ? (routeResult?.route ?? []).map((l) => ({ lat: l.latitude, lng: l.longitude })) : [],
        routeStatus,
      });
    }
    return runs.sort((a, b) => b.startAt.getTime() - a.startAt.getTime());
  },

  // O percurso gravado por outro app pede autorização da pessoa, uma corrida por vez, e só com o app aberto.
  requestRoute: async (run) => {
    const locations = await requestExerciseRoute(run.externalId);
    return locations.map((l) => ({ lat: l.latitude, lng: l.longitude }));
  },
};

export type * from './types';
