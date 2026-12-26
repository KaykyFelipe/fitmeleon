import {
  getRequestStatusForAuthorization,
  isHealthDataAvailableAsync,
  queryStatisticsCollectionForQuantity,
  queryWorkoutSamples,
  requestAuthorization,
  WorkoutActivityType,
  type Quantity,
} from '@kingstinct/react-native-healthkit';
import { Linking } from 'react-native';

import type { HealthNeed, HealthService, ImportedRun } from './types';

const STEPS = 'HKQuantityTypeIdentifierStepCount';
const READ_TYPES = {
  steps: [STEPS],
  calories: ['HKWorkoutTypeIdentifier', 'HKQuantityTypeIdentifierActiveEnergyBurned'],
  workouts: ['HKWorkoutTypeIdentifier', 'HKWorkoutRouteTypeIdentifier', 'HKQuantityTypeIdentifierDistanceWalkingRunning', 'HKQuantityTypeIdentifierActiveEnergyBurned'],
} as const satisfies Record<HealthNeed, readonly string[]>;

/** Converte uma quantidade de distância do HealthKit para metros. */
function toMeters(q: Quantity | undefined): number | null {
  if (!q) return null;
  switch (q.unit) {
    case 'm':
      return q.quantity;
    case 'km':
      return q.quantity * 1000;
    case 'mi':
      return q.quantity * 1609.344;
    case 'ft':
      return q.quantity * 0.3048;
    default:
      return null;
  }
}

/** Converte energia para kcal. */
function toKcal(q: Quantity | undefined): number | null {
  if (!q) return null;
  if (q.unit === 'kcal' || q.unit === 'Cal') return q.quantity;
  if (q.unit === 'kJ') return q.quantity / 4.184;
  return null;
}

/** Converte duração para segundos. */
function toSeconds(q: Quantity): number {
  if (q.unit === 'min') return q.quantity * 60;
  if (q.unit === 'hr') return q.quantity * 3600;
  return q.quantity;
}

export const health: HealthService = {
  source: 'apple_health',

  // Perguntar se ainda falta pedir alguma coisa não abre tela nenhuma, e já falha quando a assinatura do app não traz o Apple Saúde.
  availability: async () => {
    if (!(await isHealthDataAvailableAsync())) return 'unavailable';
    try {
      await getRequestStatusForAuthorization({ toRead: [STEPS] });
      return 'available';
    } catch (e) {
      return /entitlement/i.test(String(e)) ? 'no_access' : 'available';
    }
  },

  // A Apple não diz ao app se a leitura foi negada: o sim dela só significa que a pergunta foi feita.
  requestAccess: async (needs) => ((await requestAuthorization({ toRead: [...new Set(needs.flatMap((n) => [...READ_TYPES[n]]))] })) ? needs : []),

  // Por dias, como no app Saúde: o que atravessa a meia-noite é dividido entre os dois dias.
  readSteps: async (from, to) => {
    const days = await queryStatisticsCollectionForQuantity(STEPS, ['cumulativeSum'], from, { day: 1 }, { unit: 'count', filter: { date: { startDate: from, endDate: to } } });
    const own = days.find((d) => d.startDate && Math.abs(d.startDate.getTime() - from.getTime()) < 3600 * 1000);
    return own?.sumQuantity ? Math.round(own.sumQuantity.quantity) : null;
  },

  readWorkouts: async (from, to) => {
    const workouts = await queryWorkoutSamples({ limit: 0, ascending: false, filter: { date: { startDate: from, endDate: to } } });
    return workouts.flatMap((w) => {
      const calories = toKcal(w.totalEnergyBurned);
      return calories ? [{ startAt: w.startDate, durationS: toSeconds(w.duration), calories }] : [];
    });
  },

  open: () => Linking.openURL('x-apple-health://'),

  readRecentRuns: async (days) => {
    const startDate = new Date(Date.now() - days * 24 * 3600 * 1000);
    const workouts = await queryWorkoutSamples({
      limit: 50,
      ascending: false,
      filter: { workoutActivityType: WorkoutActivityType.running, date: { startDate } },
    });

    const runs: ImportedRun[] = [];
    for (const workout of workouts) {
      // O percurso pode chegar depois do treino (sincronização do relógio); sem ele, a corrida entra sem mapa.
      const routes = await workout.getWorkoutRoutes().catch(() => []);
      const route = routes.flatMap((r) => r.locations.map((l) => ({ lat: l.latitude, lng: l.longitude })));
      runs.push({
        source: 'apple_health',
        externalId: workout.uuid,
        recordedBy: workout.sourceRevision?.source?.name ?? null,
        startAt: workout.startDate,
        durationS: toSeconds(workout.duration),
        distanceM: toMeters(workout.totalDistance),
        calories: toKcal(workout.totalEnergyBurned),
        route,
        routeStatus: route.length > 1 ? 'data' : 'none',
      });
    }
    return runs;
  },

  requestRoute: async (run) => run.route,
};

export type * from './types';
