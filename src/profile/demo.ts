import { useSyncExternalStore } from 'react';

import type { WorkoutModality } from '@/theme';
import type { Activity, Profile } from './types';

/**
 * Dados de exemplo, só no desenvolvimento, para ver o Perfil cheio como no protótipo.
 * Liga em Configurações, vale até recarregar o app e nunca grava nada no Firestore.
 */
let on = false;
const listeners = new Set<() => void>();

export function setDemo(next: boolean) {
  on = __DEV__ && next;
  listeners.forEach((l) => l());
}

export function useDemo(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => on,
    () => false,
  );
}

export const DEMO_PROFILE: Profile = {
  name: 'Diego',
  bio: 'Corrida, academia e crossfit. Treinando para a primeira meia maratona.',
  privateAccount: false,
  followers: 1284,
  following: 312,
};

const PATTERN: (WorkoutModality | null)[] = ['run', 'gym', 'crossfit', 'home', 'gym', 'run', 'run', 'gym', 'home', 'crossfit', 'gym', 'run', null];

export function demoActivities(now: Date): Activity[] {
  const list: Activity[] = [];
  const weekday = (now.getDay() + 6) % 7;
  for (let ago = 0; ago < 84; ago++) {
    const modality = PATTERN[ago % PATTERN.length];
    // Uma semana parada, para a sequência ficar em seis semanas.
    const week = Math.max(0, Math.ceil((ago - weekday) / 7));
    if (!modality || week === 6) continue;
    const wave = 1 + Math.sin(ago * 1.7) * 0.3 - ago * 0.004;
    list.push({
      id: `demo-${ago}`,
      modality,
      title: 'Exemplo',
      startAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago, 6, 40),
      durationS: Math.round((modality === 'home' ? 1500 : 2700) * wave),
      calories: Math.round(320 * wave),
      run: modality === 'run' ? { distanceM: 8200 * wave, elevationM: Math.round(38 * wave) } : null,
      sets: modality === 'gym' ? Array.from({ length: 17 }, () => ({ reps: 10, weightKg: Math.round(26 * wave) })) : [],
      wod: modality === 'crossfit' ? { name: '21-15-9', record: ago < 7 } : null,
    });
  }
  return list;
}
