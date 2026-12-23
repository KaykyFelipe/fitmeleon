import type { Activity } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { distanceM, encodePolyline, type Point } from '../lib/geo.ts';
import { kindOf, kmhText, RUN_KINDS, type RunKind } from './run-kinds.ts';

/** Contas da corrida, caminhada ou pedalada gravada pelo GPS do celular (docs/especificacao.md, "Iniciar treino"). Lógica pura: hora e tempo em milissegundos, distância em metros. */

/** O que o GPS entrega. `accuracy` é o raio de erro. `speed` vem `null` ou negativa quando o aparelho não sabe. */
export type Fix = Point & { at: number; accuracy: number | null; speed: number | null };

/** Ponto do percurso. `cut`: o primeiro depois de uma pausa, que não se liga ao anterior. */
export type TrackPoint = Point & { at: number; cut?: true };

type Pause = { from: number; to: number | null };

export type RunSession = {
  id: string;
  kind: RunKind;
  startedAt: number;
  endedAt: number | null;
  pauses: Pause[];
  distanceM: number;
  /** Tempo de corrida ao completar cada quilômetro. */
  kms: number[];
  /** Último ponto que entrou no percurso. */
  last: Fix | null;
  /** Última resposta do GPS, mesmo que o ponto não tenha entrado. */
  seenAt: number;
  accuracy: number | null;
  /** O app fechou no meio e o GPS parou: a pausa aberta não foi escolha da pessoa. */
  interrupted: boolean;
  vibrate: boolean;
  /** Já está no banco: falta só sair da tela. */
  saved: boolean;
};

/** Raio de erro acima disso não serve para medir. */
export const MAX_ERROR_M = 30;
/** Mais rápido que isso é salto do GPS. O recorde dos 100 m passa pouco de 12 m/s; de bicicleta, uma descida forte chega a 30. */
const MAX_SPEED = 12.5;
const MAX_RIDE_SPEED = 30;
/** Passo mínimo para o ponto contar. Parada, a pessoa "anda" alguns metros no GPS. */
const MIN_STEP_M = 5;
const STILL_STEP_M = 12;
const STILL_SPEED = 0.5;
/** Sem notícia do GPS por mais que isso, ao reabrir o app, a corrida volta pausada. */
export const GAP_MS = 60_000;
/** Sem notícia por mais que isso, com o app aberto, a tela avisa. */
export const SILENT_MS = 15_000;
/** Menos que isso não vira ritmo: os primeiros metros dão números sem sentido. */
const MIN_PACE_M = 50;

export const newRun = (id: string, now: number, vibrate: boolean, kind: RunKind = 'run'): RunSession => ({
  id, kind, startedAt: now, endedAt: null, pauses: [], distanceM: 0, kms: [], last: null, seenAt: now, accuracy: null, interrupted: false, vibrate, saved: false,
});

/** Diferença entre o relógio do GPS e o do celular acima disso precisa de acerto. */
const CLOCK_GAP_MS = 5000;

/**
 * O relógio do celular pode estar errado, e o do GPS nunca está. A menor demora já vista entre a hora do ponto e a chegada dele é o desacerto,
 * porque um ponto atrasado só aumenta a demora. Três pontos bastam para não confundir com um ponto velho, guardado pelo sistema.
 */
export function makeClock() {
  let [seen, gap] = [0, Infinity];
  return (at: number, now: number) => {
    seen++;
    gap = Math.min(gap, now - at);
    return seen >= 3 && Math.abs(gap) > CLOCK_GAP_MS ? at + gap : at;
  };
}

const openPause = (s: RunSession) => s.pauses.find((p) => p.to === null);
export const isPaused = (s: RunSession) => openPause(s) !== undefined;

/** Tempo de corrida até uma hora, sem as pausas. */
export function activeMs(s: RunSession, at: number): number {
  const end = Math.max(s.startedAt, Math.min(at, s.endedAt ?? at));
  const stopped = s.pauses.reduce((sum, p) => sum + Math.max(0, Math.min(p.to ?? end, end) - p.from), 0);
  return Math.max(0, end - s.startedAt - stopped);
}

export const pauseRun = (s: RunSession, now: number, interrupted = false): RunSession =>
  isPaused(s) || s.endedAt !== null ? s : { ...s, interrupted, pauses: [...s.pauses, { from: Math.max(now, s.startedAt), to: null }] };

export const resumeRun = (s: RunSession, now: number): RunSession => ({
  ...s, interrupted: false, seenAt: now, pauses: s.pauses.map((p) => (p.to === null ? { ...p, to: Math.max(now, p.from) } : p)),
});

/** Terminar com a corrida pausada vale a hora da pausa. */
export function endRun(s: RunSession, now: number): RunSession {
  const pause = openPause(s);
  return { ...s, endedAt: pause?.from ?? now, interrupted: false, pauses: s.pauses.filter((p) => p !== pause) };
}

/** O app caiu com a corrida aberta: ela pausa na última notícia do GPS, sem contar o tempo parado. */
export const interrupt = (s: RunSession): RunSession => pauseRun(s, s.seenAt, true);

/** Uma corrida lida do aparelho depois de um buraco no GPS volta pausada na hora em que ele parou, para não contar o tempo perdido. */
export const reopen = (s: RunSession, now: number): RunSession => (now - s.seenAt > GAP_MS ? interrupt(s) : s);

/** Junta à corrida os pontos novos do GPS. Devolve também os que entraram no percurso. */
export function record(session: RunSession, fixes: Fix[]): { session: RunSession; added: TrackPoint[] } {
  const s = { ...session, kms: [...session.kms] };
  const added: TrackPoint[] = [];
  const maxSpeed = s.kind === 'ride' ? MAX_RIDE_SPEED : MAX_SPEED;
  for (const fix of fixes) {
    // Com a tela apagada, o celular entrega os pontos em lotes, e um lote pode chegar repetido.
    if (fix.at <= s.seenAt || fix.at < s.startedAt || (s.endedAt !== null && fix.at > s.endedAt)) continue;
    s.seenAt = fix.at;
    s.accuracy = fix.accuracy;
    if (fix.accuracy !== null && fix.accuracy > MAX_ERROR_M) continue;
    if (s.pauses.some((p) => fix.at >= p.from && (p.to === null || fix.at < p.to))) continue;

    const { last } = s;
    const point: TrackPoint = { lat: fix.lat, lng: fix.lng, at: fix.at };
    if (!last || s.pauses.some((p) => p.from >= last.at && p.to !== null && p.to <= fix.at)) {
      s.last = fix;
      added.push(last ? { ...point, cut: true } : point);
      continue;
    }
    const step = distanceM(last, fix);
    const still = fix.speed !== null && fix.speed >= 0 && fix.speed < STILL_SPEED;
    if (step < Math.max(still ? STILL_STEP_M : MIN_STEP_M, Math.min(fix.accuracy ?? 0, 20) / 2)) continue;
    if (step / ((fix.at - last.at) / 1000) > maxSpeed) continue;

    const [from, to] = [activeMs(s, last.at), activeMs(s, fix.at)];
    for (let next = (s.kms.length + 1) * 1000; next <= s.distanceM + step; next += 1000) {
      s.kms.push(Math.round(from + ((next - s.distanceM) / step) * (to - from)));
    }
    s.distanceM += step;
    s.last = fix;
    added.push(point);
  }
  return { session: s, added };
}

/** Segundos por quilômetro, ou `null` quando ainda é cedo para dizer. */
const paceOf = (meters: number, ms: number) => (meters >= MIN_PACE_M ? ms / meters : null);
export const averagePace = (s: RunSession, now: number) => paceOf(s.distanceM, activeMs(s, now));
/** Ritmo do quilômetro em andamento. */
export const kmPace = (s: RunSession, now: number) => paceOf(s.distanceM - s.kms.length * 1000, activeMs(s, now) - (s.kms.at(-1) ?? 0));

/** Segundos gastos em cada quilômetro completo. */
export const splits = (s: RunSession) => s.kms.map((ms, i) => Math.round((ms - (s.kms[i - 1] ?? 0)) / 1000));

/** 5:45. `null` vira um traço. */
export function paceText(secondsPerKm: number | null): string {
  if (secondsPerKm === null || !Number.isFinite(secondsPerKm)) return '--';
  const total = Math.round(secondsPerKm);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** O mesmo número do jeito de cada tipo: 5:45 por quilômetro a pé, 21,6 km/h de bicicleta. */
export const rateText = (kind: RunKind, secondsPerKm: number | null) =>
  kind === 'ride' && secondsPerKm ? kmhText(3600 / secondsPerKm) : paceText(secondsPerKm);
export const rateUnit = (kind: RunKind) => (kind === 'ride' ? 'km/h' : '/km');

/** 4,28. Corta em vez de arredondar: 4,999 ainda não são 5 km. */
export const kmText = (meters: number) =>
  (Math.floor(meters / 10) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export type Signal = 'searching' | 'weak' | 'good' | 'strong';
/** Força do sinal pelo raio de erro. */
export function signalOf(accuracy: number | null, silentMs: number): Signal {
  if (accuracy === null || silentMs > SILENT_MS || accuracy > 100) return 'searching';
  return accuracy > MAX_ERROR_M ? 'weak' : accuracy > 12 ? 'good' : 'strong';
}

/** Trechos do percurso, separados onde houve pausa. */
export function segments(track: TrackPoint[]): Point[][] {
  const list: Point[][] = [];
  for (const { lat, lng, cut } of track) {
    if (cut || list.length === 0) list.push([]);
    list[list.length - 1].push({ lat, lng });
  }
  return list;
}

/** O percurso como vai para o banco: um texto por trecho. */
export const routeLines = (track: TrackPoint[]) => segments(track).filter((s) => s.length > 1).map(encodePolyline);

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export function runActivity(s: RunSession): Omit<Activity, 'id'> {
  const startAt = new Date(s.startedAt);
  return {
    modality: 'run',
    title: `${RUN_KINDS[s.kind].label} de ${WEEKDAYS[startAt.getDay()]}`,
    startAt,
    durationS: Math.round(activeMs(s, s.endedAt ?? s.seenAt) / 1000),
    calories: null,
    // A altura do GPS erra demais para somar subidas.
    run: { kind: s.kind, distanceM: Math.round(s.distanceM), elevationM: null, splits: splits(s) },
    sets: [],
    wod: null,
    moves: [],
  };
}

/** Recorde compara só com o mesmo tipo: a caminhada não disputa com a corrida. */
const sameKind = (kind: RunKind, history: Activity[]) => history.filter((a) => a.run && kindOf(a) === kind);

/** O quilômetro mais rápido de todos. Precisa de outra atividade com quilômetros marcados para comparar. */
export function isFastestKm(kind: RunKind, kms: number[], history: Activity[]): boolean {
  const others = sameKind(kind, history).flatMap((a) => a.run?.splits ?? []);
  return others.length > 0 && kms.length > 0 && Math.min(...kms) < Math.min(...others);
}

/** A mais longa de todas. A primeira não conta como recorde. */
export function isLongest(kind: RunKind, meters: number, history: Activity[]): boolean {
  const others = sameKind(kind, history).filter((a) => (a.run?.distanceM ?? 0) > 0).map((a) => a.run?.distanceM ?? 0);
  return others.length > 0 && meters > Math.max(...others);
}
