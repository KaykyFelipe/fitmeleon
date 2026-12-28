import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Linking, Platform } from 'react-native';

import { MODALITY_COLORS } from '@/theme';
import type { Fix } from '@/workouts/run';
import { toFixes } from './gps';
import { askNotifications } from './notifications';

const TASK = 'fitmeleon-corrida';

let receive: (fixes: Fix[]) => void | Promise<void> = () => {};
export const onRecorded = (next: typeof receive) => {
  receive = next;
};

// Precisa rodar assim que o app abre, mesmo sem tela: é por aqui que o sistema entrega os pontos com o celular bloqueado.
TaskManager.defineTask<{ locations?: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
  if (!error && data?.locations) await receive(toFixes(data.locations, Date.now()));
});

export const recorderOn = () => Location.hasStartedLocationUpdatesAsync(TASK);

/** Só pode ser chamada com o app na tela: o Android não deixa começar em segundo plano. `title` é o do aviso fixo dele. */
export async function startRecorder(title: string) {
  // Sem essa permissão o GPS grava do mesmo jeito, mas o aviso fixo do Android não aparece.
  if (Platform.OS === 'android') await askNotifications().catch(() => false);
  await Location.startLocationUpdatesAsync(TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: 1000,
    distanceInterval: 0,
    // Com a tela apagada, junta alguns segundos por entrega, para poupar bateria.
    deferredUpdatesInterval: 5000,
    activityType: Location.ActivityType.Fitness,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: title,
      notificationBody: 'O GPS está gravando. Toque para voltar.',
      notificationColor: MODALITY_COLORS.dark.run,
      // Fechar o app na lista de recentes não derruba a gravação.
      killServiceOnDestroy: false,
    },
  });
}

export async function stopRecorder() {
  if (await recorderOn()) await Location.stopLocationUpdatesAsync(TASK);
}

/**
 * Quanto a altura do GPS passa da do nível do mar aqui: no Brasil, a diferença vai de poucos metros a mais de 20, e quase não muda em uma corrida.
 * Vem da parte nova do expo-location, ainda em teste, e o Android só sabe a partir do 14. Sem ela, a corrida grava igual.
 */
export async function seaGap(): Promise<number | null> {
  try {
    const { Location: Next } = await import('expo-location/next');
    const here = await Next.getPosition({ maxCachedAge: 60, timeout: 20 });
    return here && here.altitude !== null && here.mslAltitude !== null ? here.altitude - here.mslAltitude : null;
  } catch {
    return null;
  }
}

/** Algumas marcas de Android desligam apps em segundo plano para poupar bateria, e só a pessoa pode liberar. */
export const openBatterySettings: (() => void) | null =
  Platform.OS === 'android'
    ? () => {
        Linking.sendIntent('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS').catch(() => Linking.openSettings());
      }
    : null;
