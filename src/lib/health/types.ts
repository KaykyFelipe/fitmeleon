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

/** Treino gravado por um relógio ou outro app, só com o que a conta das calorias do dia usa. */
export type HealthWorkout = { startAt: Date; durationS: number; calories: number };

/** O que pedir ao celular: `daily` são os passos e as calorias dos treinos; `workouts`, as corridas com percurso. */
export type HealthNeed = 'daily' | 'workouts';

export type HealthAvailability = 'available' | 'unavailable' | 'needs_update';

export interface HealthService {
  readonly source: HealthSource | null;
  availability(): Promise<HealthAvailability>;
  /**
   * Pede a leitura, em uma tela só, e devolve o que a pessoa liberou. No iPhone não dá para saber: volta tudo o que foi pedido.
   * Falha quando o app foi instalado sem acesso ao Apple Saúde.
   */
  requestAccess(needs: HealthNeed[]): Promise<HealthNeed[]>;
  /** Passos entre a meia-noite de `from` e `to`, sem contar duas vezes o que o relógio e o celular viram juntos. `null` sem nenhum registro. */
  readSteps(from: Date, to: Date): Promise<number | null>;
  /** Treinos com calorias no período, de qualquer app. */
  readWorkouts(from: Date, to: Date): Promise<HealthWorkout[]>;
  /** Abre o app de saúde do celular, para conferir as permissões. */
  open(): Promise<void>;
  /** Corridas dos últimos `days` dias, da mais nova para a mais antiga. */
  readRecentRuns(days: number): Promise<ImportedRun[]>;
  /** Android: abre a autorização do percurso de uma corrida gravada por outro app. */
  requestRoute(run: ImportedRun): Promise<Point[]>;
}
