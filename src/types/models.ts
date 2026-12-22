/**
 * Tipos dos documentos do Cloud Firestore (docs/especificacao.md, seção 6).
 * Unidades: peso em kg, distância em metros, tempo em segundos. Horários em UTC (Timestamp).
 */
import type { Timestamp } from 'firebase/firestore';

import type { PostType, WorkoutModality } from '@/theme';

export type Visibility = 'public' | 'followers';

/** users/{uid} — perfil público. */
export type UserProfile = {
  username: string;
  name: string;
  bio: string;
  photoUrl: string | null;
  /** Fuso IANA, ex.: "America/Sao_Paulo". Usado para calcular semana e sequência. */
  timeZone: string;
  privateAccount: boolean;
  /** Escolha feita no primeiro post; null até lá. */
  defaultPostVisibility: Visibility | null;
  counts: { activities: number; followers: number; following: number };
  createdAt: Timestamp;
};

export type ActivitySource = 'manual' | 'apple_health' | 'health_connect';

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

export type PostMedia = { url: string; kind: 'photo' | 'video'; width: number; height: number; order: number };

/** Cópia dos números que o post mostra (sem batimento, peso nem sono). */
export type PostAttachment =
  | { kind: 'activity'; activityId: string; modality: WorkoutModality; title: string; durationS: number; run: Omit<RunData, 'hasRoute'> | null; sets: WorkoutSet[] | null; wod: WodData | null; calories: number | null }
  | { kind: 'meal'; mealId: string; kcal: number | null; proteinG: number | null; carbsG: number | null; fatG: number | null };

/** posts/{id} */
export type Post = {
  authorId: string;
  author: { username: string; name: string; photoUrl: string | null };
  type: PostType;
  text: string;
  place: string | null;
  visibility: Visibility;
  attachment: PostAttachment | null;
  media: PostMedia[];
  /** Percurso sem os primeiros e os últimos 200 m, gerado pelo servidor. */
  publicRoute: LatLng[] | null;
  likeCount: number;
  commentCount: number;
  createdAt: Timestamp;
};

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
