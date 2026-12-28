import * as Location from 'expo-location';

import { heightOf } from '@/workouts/climb';
import type { Fix } from '@/workouts/run';
import { makeClock } from '@/workouts/run';

/** Situação do GPS para gravar. `ask`: ainda dá para pedir. `blocked` e `approximate`: só nos ajustes. `off`: a localização do celular está desligada. */
export type GpsAccess = 'granted' | 'ask' | 'blocked' | 'approximate' | 'off';

/** Vê a permissão e, com `ask`, abre o pedido do sistema. O app só pede "durante o uso": quem mantém a gravação com a tela apagada é o aviso fixo (Android) e o indicador azul (iPhone). */
export async function gpsAccess(ask: boolean): Promise<GpsAccess> {
  const p = ask ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync();
  if (!p.granted) return p.canAskAgain ? 'ask' : 'blocked';
  if (p.android?.accuracy === 'coarse' || p.ios?.accuracy === 'reduced') return 'approximate';
  return (await Location.hasServicesEnabledAsync()) ? 'granted' : 'off';
}

const clock = makeClock();

/** Do formato do Expo para o da corrida. Precisão negativa é como o iPhone diz que o ponto não vale. */
export function toFixes(locations: Location.LocationObject[], now: number): Fix[] {
  return locations
    .filter(({ coords }) => coords.accuracy === null || coords.accuracy >= 0)
    .map(({ coords, timestamp }) => ({
      lat: coords.latitude, lng: coords.longitude, at: clock(timestamp, now), accuracy: coords.accuracy, speed: coords.speed,
      height: heightOf(coords.altitude, coords.altitudeAccuracy),
    }));
}

/** Acompanha o GPS com o app aberto, um ponto por segundo. Devolve como parar. */
export async function watchGps(onFixes: (fixes: Fix[]) => void, onError?: () => void): Promise<() => void> {
  const watch = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
    (location) => onFixes(toFixes([location], Date.now())),
    onError,
  );
  return () => watch.remove();
}
