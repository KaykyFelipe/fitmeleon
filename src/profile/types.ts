import type { WorkoutModality } from '@/theme';

/** Atividade de `users/{uid}/activities` (docs/especificacao.md, seção 6). Peso em kg, distância em metros, tempo em segundos. */
export type Activity = {
  id: string;
  modality: WorkoutModality;
  title: string;
  startAt: Date;
  durationS: number;
  calories: number | null;
  run: { distanceM: number; elevationM: number | null } | null;
  sets: { reps: number; weightKg: number }[];
  wod: { name: string; record: boolean } | null;
};

/** Perfil público de `users/{uid}`. Só existe depois que a pessoa salva em Editar perfil. */
export type Profile = {
  name: string;
  bio: string;
  privateAccount: boolean;
  followers: number;
  following: number;
};
