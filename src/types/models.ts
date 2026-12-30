/**
 * Tipos dos documentos do Cloud Firestore (docs/especificacao.md, seção 6).
 * Unidades: peso em kg, distância em metros, tempo em segundos. Horários em UTC (Timestamp).
 */
import type { Timestamp } from 'firebase/firestore';

import type { WorkoutModality } from '@/theme';

export type Visibility = 'public' | 'followers';

/** users/{uid} — perfil público. */
export type UserProfile = {
  username: string | null;
  name: string;
  bio: string;
  photoUrl: string | null;
  /** Fuso IANA, ex.: "America/Sao_Paulo". Usado para calcular semana e sequência. */
  timeZone: string;
  /** Selos: o app só lê. `owner` é o preto dos donos; `plan`, com `planUntil` (nulo no vitalício), é o azul do Plus ou o laranja do PRO; o antigo `vip` é azul. */
  owner?: boolean;
  plan?: 'plus' | 'pro';
  planUntil?: Timestamp | null;
  /** Cópia pública da suspensão: a conta some para os outros até lá. */
  suspendedUntil?: Timestamp;
  vip?: boolean;
  privateAccount: boolean;
  /** Escolha feita no primeiro post; null até lá. */
  defaultPostVisibility: Visibility | null;
  counts: { activities: number; followers: number; following: number };
  createdAt: Timestamp;
};

export type ActivitySource = 'manual' | 'apple_health' | 'health_connect' | 'hevy';

export type RunSplit = { distanceM: number; durationS: number };

export type RunData = {
  distanceM: number;
  /** Segundos por km. */
  paceSPerKm: number;
  elevationM: number | null;
  splits: RunSplit[];
  /** Há percurso em activities/{id}/route/full. */
  hasRoute: boolean;
  /** Nome do local de partida, ex.: "Parque Ibirapuera, São Paulo". */
  placeName: string | null;
};

export type WorkoutSet = {
  exerciseId: string;
  order: number;
  reps: number;
  weightKg: number | null;
  isRecord: boolean;
};

export type WodData = {
  name: string;
  format: string;
  movements: string[];
  result: string;
  rx: boolean;
};

/** users/{uid}/activities/{id} — privada; o id de importadas é `${source}_${externalId}`. */
export type Activity = {
  modality: WorkoutModality;
  title: string;
  startAt: Timestamp;
  durationS: number;
  source: ActivitySource;
  externalId: string | null;
  calories: number | null;
  /** Dado sensível: nunca é copiado para posts. */
  avgHeartRate: number | null;
  run: RunData | null;
  sets: WorkoutSet[] | null;
  wod: WodData | null;
  /** Preenchido quando a atividade é publicada. */
  postId: string | null;
};

export type LatLng = { lat: number; lng: number };

/** users/{uid}/activities/{id}/route/full — percurso completo, só o dono lê. */
export type Route = { points: LatLng[]; updatedAt: Timestamp };

/** users/{uid}/meals/{id} */
export type Meal = {
  mealType: string;
  eatenAt: Timestamp;
  kcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  postId: string | null;
};

/** posts/{id}: veja `src/feed/post.ts`, que diz o que vai no post, e as regras em `firebase/firestore.rules`. */

export type FollowStatus = 'pending' | 'accepted';

/** follows/{followerId}_{followeeId} */
export type Follow = { followerId: string; followeeId: string; status: FollowStatus; createdAt: Timestamp };

export type HealthDataGroup = 'workouts' | 'distanceRoutes' | 'heartRate' | 'stepsEnergy' | 'weightMeasures' | 'sleep';

/** users/{uid}/healthConnections/{source} */
export type HealthConnection = {
  source: Exclude<ActivitySource, 'manual'>;
  enabled: Record<HealthDataGroup, boolean>;
  lastSyncAt: Timestamp | null;
};

/** users/{uid}/consents/{id} */
export type Consent = { purpose: string; textVersion: string; grantedAt: Timestamp; withdrawnAt: Timestamp | null };

export type MedalMetal = 'bronze' | 'silver' | 'gold' | 'platinum';
