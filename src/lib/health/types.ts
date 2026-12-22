import type { Point } from '@/lib/geo';

export type HealthSource = 'apple_health' | 'health_connect';

/**
 * - `data`: percurso lido.
 * - `none`: a corrida não tem percurso (ex.: Garmin pelo Apple Saúde, esteira).
 * - `consent_required`: Android, percurso gravado por outro app; a pessoa precisa autorizar.
 */
export type RouteStatus = 'data' | 'none' | 'consent_required';

/** Corrida lida da saúde do celular, antes de virar atividade no Firestore. */
export type ImportedRun = {
  source: HealthSource;
  /** Id do registro na fonte; com `source`, forma o id da atividade (sem duplicar). */
  externalId: string;
  /** App ou aparelho que gravou (ex.: "Strava", "Apple Watch"). */
  recordedBy: string | null;
  startAt: Date;
  durationS: number;
  distanceM: number | null;
  calories: number | null;
  route: Point[];
  routeStatus: RouteStatus;
};

export type HealthAvailability = 'available' | 'unavailable' | 'needs_update';

export interface HealthService {
  readonly source: HealthSource | null;
  availability(): Promise<HealthAvailability>;
  /** Pede acesso de leitura aos dados usados na prova: treinos, percurso, distância e calorias. */
  requestAccess(): Promise<boolean>;
  /** Corridas dos últimos `days` dias, da mais nova para a mais antiga. */
  readRecentRuns(days: number): Promise<ImportedRun[]>;
  /** Android: abre a autorização do percurso de uma corrida gravada por outro app. */
  requestRoute(run: ImportedRun): Promise<Point[]>;
}
