import { router, type Href } from 'expo-router';

import { spark, type Spark } from './streak-spark';
import type { Activity } from './types';

/** O que a tela da Sequência vai mostrar depois de um treino. Sem isso, ela mostra a semana como está. */
export type Show = Spark & {
  /** Já com o treino novo: a tela não espera o servidor devolver a lista. */
  activities: Activity[];
  /** Para onde o Continuar leva. Sem destino, volta para a tela de antes. */
  next: Href | null;
};

let waiting: Show | null = null;

/** O que a tela mostra ao abrir. Ela larga em seguida, para abrir de novo não repetir a festa. */
export const waitingShow = () => waiting;
export const dropShow = () => {
  waiting = null;
};

/**
 * Depois de um treino salvo: se ele acendeu a semana ou o dia, abre a tela da Sequência e devolve `true`.
 * `next` troca a tela do treino pela da Sequência; sem ele, a Sequência abre por cima.
 */
export function celebrate(history: Activity[], saved: Activity, next: Href | null, now = new Date()): boolean {
  const found = spark(history, saved, now);
  if (!found) return false;
  waiting = { ...found, activities: [saved, ...history.filter((a) => a.id !== saved.id)], next };
  if (next) router.replace('/sequencia');
  else router.push('/sequencia');
  return true;
}
