import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { Fix } from '@/workouts/run';
import { gpsAccess, watchGps, type GpsAccess } from './gps';

/** Permissão e sinal do GPS antes da largada. Não abre o pedido do sistema sozinho: primeiro a tela explica para quê. */
export function useGps(active: boolean) {
  const [access, setAccess] = useState<GpsAccess | null>(null);
  const [fix, setFix] = useState<Fix | null>(null);

  useEffect(() => {
    if (!active) return;
    let alive = true;
    // A pessoa pode ir aos ajustes liberar e voltar.
    const check = () => gpsAccess(false).then((next) => alive && setAccess(next), () => alive && setAccess('off'));
    check();
    const app = AppState.addEventListener('change', (next) => next === 'active' && check());
    return () => {
      alive = false;
      app.remove();
    };
  }, [active]);

  useEffect(() => {
    if (!active || access !== 'granted') return;
    let alive = true;
    let stop = () => {};
    watchGps((fixes) => alive && setFix(fixes[fixes.length - 1] ?? null)).then(
      (end) => {
        if (alive) stop = end;
        else end();
      },
      () => alive && setAccess('off'),
    );
    return () => {
      alive = false;
      stop();
    };
  }, [active, access]);

  return { access, fix, ask: () => gpsAccess(true).then(setAccess, () => setAccess('off')) };
}
