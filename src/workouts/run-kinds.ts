import type { Activity } from '@/profile/types';

/** Tipos de atividade que o GPS grava na área de Corrida (docs/especificacao.md, "Iniciar treino"). Lógica pura. */

export type RunKind = 'run' | 'walk' | 'ride' | 'hike' | 'trail';

type KindInfo = {
  label: string;
  /** Como as frases chamam a atividade. São todas femininas: "a caminhada pausou". */
  word: string;
  icon: 'run' | 'walk' | 'bike' | 'hiking' | 'image-filter-hdr';
  hint: string;
};
export const RUN_KINDS: Record<RunKind, KindInfo> = {
  run: { label: 'Corrida', word: 'corrida', icon: 'run', hint: 'Rua, parque ou pista' },
  walk: { label: 'Caminhada', word: 'caminhada', icon: 'walk', hint: 'No seu passo' },
  ride: { label: 'Pedalada', word: 'pedalada', icon: 'bike', hint: 'Rua ou ciclovia' },
  hike: { label: 'Trilha', word: 'trilha', icon: 'hiking', hint: 'A pé, na natureza' },
  trail: { label: 'Corrida em trilha', word: 'corrida', icon: 'image-filter-hdr', hint: 'Terra e subida' },
};

/** Ordem na tela de escolha. */
export const RUN_KIND_ORDER: RunKind[] = ['run', 'walk', 'ride', 'hike', 'trail'];

/** Lê o que veio do aparelho ou do banco. Sem tipo é corrida: as gravadas antes de existir a escolha. */
export const toKind = (v: unknown): RunKind => RUN_KIND_ORDER.find((k) => k === v) ?? 'run';
export const kindOf = (a: Pick<Activity, 'run'>): RunKind => toKind(a.run?.kind);

const metersOf = (a: Activity) => a.run?.distanceM ?? 0;
export const isRide = (a: Pick<Activity, 'run'>) => a.run !== null && kindOf(a) === 'ride';
/** Metros a pé. A pedalada fica de fora das somas: um passeio de bicicleta esconderia semanas de corrida. */
export const footMeters = (a: Activity) => (isRide(a) ? 0 : metersOf(a));
export const rideMeters = (a: Activity) => (isRide(a) ? metersOf(a) : 0);

export const kmh = (meters: number, seconds: number) => (meters / seconds) * 3.6;
export const kmhText = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
