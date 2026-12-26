import type { Point } from '@/lib/geo';
import type { HealthPart } from '@/lib/steps/types';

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

/** O que pedir ao celular: os passos, as calorias dos treinos ou as corridas com percurso. */
export type HealthNeed = HealthPart | 'workouts';

/** `no_access`: o iPhone tem o Apple Saúde, mas este app foi instalado com uma assinatura que não pode ler nada dele. */
export type HealthAvailability = 'available' | 'unavailable' | 'needs_update' | 'no_access';

export interface HealthService {
  readonly source: HealthSource | null;
  availability(): Promise<HealthAvailability>;
  /**
   * Abre a tela de permissão do próprio Apple Saúde ou Health Connect e devolve o que a pessoa liberou.
   * No iPhone não dá para saber: volta tudo o que foi pedido.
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
