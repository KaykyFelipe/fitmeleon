import type { Badge } from './badge';
import type { WorkoutModality } from '@/theme';
import type { SportData } from '@/workouts/more-sports';
import type { RunKind } from '@/workouts/run-kinds';

/** Uma série de um exercício. `record`: carga maior que todas as anteriores da pessoa nesse exercício. */
export type WorkoutSet = {
  exercise: string;
  reps: number;
  weightKg: number;
  record: boolean;
  /** Drop-set: baixou a carga e seguiu, sem descansar. Não conta como série nova. */
  drop?: boolean;
  /** Bi-set: feito junto com o exercício que vem antes na lista. */
  joined?: boolean;
};

/** Cardio dentro de um treino de musculação: tempo no lugar de séries e carga. */
export type Cardio = {
  exercise: string;
  durationS: number;
  /** Só quando a pessoa informou. */
  distanceM: number | null;
  /** Quantas linhas de `sets` vieram antes dele: diz se foi no começo, no meio ou no fim. */
  at: number;
};

/** Movimento de WOD ou de treino em casa, com o total de repetições, se a pessoa informou. */
export type Move = { name: string; reps: number | null };

export const WOD_FORMATS = ['For Time', 'AMRAP', 'EMOM', 'Outro'] as const;
export type WodFormat = (typeof WOD_FORMATS)[number];

export type Wod = { name: string; format: WodFormat; result: string; rx: boolean; record: boolean };

/** Atividade de `users/{uid}/activities` (docs/especificacao.md, seção 6). Peso em kg, distância em metros, tempo em segundos. */
export type Activity = {
  id: string;
  modality: WorkoutModality;
  title: string;
  startAt: Date;
  durationS: number;
  calories: number | null;
  /** `kind`: corrida, caminhada, pedalada…; sem ele, é corrida. `elevationM`: quanto subiu, somado. `altitudeM`: altura média do caminho, acima do nível do mar. `splits`: segundos de cada quilômetro completo, só nas gravadas pelo app. `active`: gasto médio sem o repouso (MET), somado trecho a trecho na gravação; não depende do peso. `met`: o mesmo com o repouso e o tempo em pé, só nas gravadas até 30/12/2026. */
  run: { kind?: RunKind; distanceM: number; elevationM: number | null; altitudeM?: number | null; splits?: number[]; active?: number; met?: number } | null;
  /** Só nos outros esportes: qual foi, os números e as escolhas. */
  sport?: SportData;
  sets: WorkoutSet[];
  /** Só na musculação, quando teve. */
  cardio?: Cardio[];
  wod: Wod | null;
  /** Movimentos do WOD ou do treino em casa. */
  moves: Move[];
  /** Voltas completas do treino em casa, se a pessoa contou. */
  rounds?: number | null;
  /** Ficha usada no treino. */
  planId?: string | null;
  /** Post em que o treino foi publicado. */
  postId?: string | null;
  /** Veio de um app de saúde: nunca aparece para os outros sozinho, nem na conta do Ranking. */
  fromHealth?: boolean;
};

/** Perfil público de `users/{uid}`. Só existe depois que a pessoa salva em Editar perfil. */
export type Profile = {
  name: string;
  /** O @, sem o @. `null` para quem ainda não escolheu. */
  username: string | null;
  bio: string;
  /** Endereço da foto no Firebase Storage. */
  photoUrl: string | null;
  /** O selo ao lado do nome. Só o painel dos donos muda. */
  badge: Badge | null;
  privateAccount: boolean;
  /** Quantas atividades os outros veem. Sem as que vieram de um app de saúde. `null` em quem ainda não abriu uma versão que conta. */
  activityCount: number | null;
  followers: number;
  following: number;
};
