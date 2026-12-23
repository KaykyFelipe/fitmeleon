import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePathname } from 'expo-router';
import { useSyncExternalStore } from 'react';

import { colors, MODALITIES, type WorkoutModality } from '@/theme';

/** Esporte aberto na área de treino. O aparelho lembra o último, para a pessoa voltar direto ao dela. */

/** Ordem no leque, de cima para baixo. */
export const SPORTS: WorkoutModality[] = ['gym', 'run', 'crossfit', 'home'];
const KEY = 'fitmeleon.esporte';

let current: WorkoutModality = 'gym';
let chosen = false;
const listeners = new Set<() => void>();
const show = (sport: WorkoutModality) => {
  current = sport;
  listeners.forEach((l) => l());
};

AsyncStorage.getItem(KEY)
  .then((saved) => {
    const sport = SPORTS.find((s) => s === saved);
    // Quem já escolheu enquanto o aparelho lia não pode ser desfeito.
    if (sport && !chosen) show(sport);
  })
  .catch(() => {});

export function chooseSport(sport: WorkoutModality) {
  chosen = true;
  show(sport);
  AsyncStorage.setItem(KEY, sport).catch(() => {});
}

export function useSport(): WorkoutModality {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => 'gym',
  );
}

/** Na área de um esporte, os botões da barra e o halter ficam da cor dele; fora dela, no verde das ações. */
export function useAccent(): { inSport: boolean; accent: string } {
  const sport = useSport();
  const inSport = usePathname() === '/treinos';
  return { inSport, accent: inSport ? MODALITIES[sport].color : colors.action };
}
