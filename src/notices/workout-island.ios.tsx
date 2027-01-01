import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState, Image } from 'react-native';

import { findExercise } from '@/workouts/catalog';
import { applyTap, islandWorkout, type Art } from '@/workouts/island';
import { useLiveSession } from '@/workouts/live-store';
import { MOVE_ART } from '@/workouts/move-art';
import { setWorkout, watchTaps } from './island';

/** Junta os toques seguidos no teclado de carga. */
const WAIT_MS = 250;

/** O caminho da imagem dentro do app, igual em qualquer instalação. No desenvolvimento ela vem do computador, e a ilha fica com o ícone. */
function pathOf(image: number): string | null {
  const inside = Image.resolveAssetSource(image)?.uri.split('.app/')[1];
  return inside ? decodeURIComponent(inside) : null;
}
function artOf(name: string): Art | null {
  const still = MOVE_ART[findExercise(name)?.id ?? '']?.().still;
  const [body, lit] = still?.map(pathOf) ?? [];
  return body && lit ? { body, lit } : null;
}

/** O treino ao vivo na Ilha Dinâmica: acompanha cada mudança e guarda o que a pessoa marcou por ela. */
export function WorkoutIsland({ uid }: { uid: string }) {
  const { session, apply } = useLiveSession(uid);
  const seen = useRef(0);
  const [round, setRound] = useState(0);
  const ready = session !== null;

  const show = useEffectEvent(() => {
    if (session) void setWorkout(islandWorkout(session, uid, seen.current, Date.now(), artOf)).catch(() => {});
  });
  useEffect(() => {
    const timer = setTimeout(show, WAIT_MS);
    return () => clearTimeout(timer);
  }, [round, session]);
  // Ao sair do app, sem esperar: o sistema pode pará-lo logo em seguida.
  useEffect(() => {
    const away = AppState.addEventListener('change', (s) => s !== 'active' && show());
    return () => away.remove();
  }, []);

  const save = useEffectEvent((step: Parameters<typeof apply>[0]) => apply(step));
  useEffect(() => {
    if (!ready) return;
    return watchTaps(uid, 'workout', async (taps) => {
      const saved = save((s) => taps.reduce(applyTap, s));
      seen.current = Math.max(seen.current, ...taps.map((t) => t.n));
      // Mesmo sem mudança no treino, a ilha volta a ser igual a ele.
      setRound((r) => r + 1);
      await saved;
    });
  }, [ready, uid]);
  return null;
}
