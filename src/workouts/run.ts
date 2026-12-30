import type { Activity } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { distanceM, encodePolyline, type Point } from '../lib/geo.ts';
import { formatNumber } from '../lib/format.ts';
import { meterCost } from './calories.ts';
import { climb, elevationOf, level, newClimb, type Climb, type Height } from './climb.ts';
import { kindOf, kmh, kmhText, RUN_KINDS, type RunKind } from './run-kinds.ts';

/** Contas da corrida, caminhada ou pedalada gravada pelo GPS do celular (docs/especificacao.md, "Iniciar treino"). Lógica pura: hora e tempo em milissegundos, distância em metros. */

/** O que o GPS entrega. `accuracy` é o raio de erro. `speed` vem `null` ou negativa quando o aparelho não sabe. */
export type Fix = Point & { at: number; accuracy: number | null; speed: number | null; height?: Height | null };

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
  /** Últimos pontos bons: dizem se a pessoa anda ou se é só o GPS balançando. */
  recent: Fix[];
  resting: boolean;
  /** O celular sabe a velocidade. Alguns mandam sempre zero, e aí o zero não quer dizer parada. */
  gauged: boolean;
  /** Gasto até aqui, sem o repouso (MET × segundos), somado em trechos curtos. `spent` é até onde a conta foi. */
  effort: number;
  spent: { ms: number; m: number };
  /** Só os trechos andando: dão o ritmo médio em movimento, que entra na conta das calorias. */
  moved: { ms: number; m: number };
  climb: Climb;
  /** Quanto a altura do GPS passa da do nível do mar onde a pessoa está, ou `null` se o celular não sabe. */
  sea: number | null;
  /** Já está no banco: falta só sair da tela. */
  saved: boolean;
};

/** Raio de erro acima disso não serve para medir. */
export const MAX_ERROR_M = 30;
/** Mais rápido que isso é salto do GPS. O recorde dos 100 m passa pouco de 12 m/s; de bicicleta, uma descida forte chega a 30. */
const MAX_SPEED = 12.5;
const MAX_WALK_SPEED = 7;
const MAX_RIDE_SPEED = 30;
/** Passo mínimo para o ponto contar, nunca menor que o erro do GPS: em passos curtos, o balanço soma mais que o caminho. */
const MIN_STEP_M = 5;
const STILL_STEP_M = 12;
const STILL_SPEED = 0.5;
/** Para dizer que a pessoa parou ou voltou a andar, vale a velocidade do meio destes segundos, e não a de um ponto só. */
const WATCH_MS = 15_000;
const WATCH_MIN_MS = 6000;
/** Metros por segundo. Entre os dois, fica como estava: quem anda devagar não pisca entre parada e andando. */
const PACE = { stop: 0.4, go: 0.6 };
/** Na trilha, com subida, anda-se mais devagar. Sem a velocidade do celular, a conta já desconta o balanço. */
const SLOW_PACE = { stop: 0.25, go: 0.4 };
/** Longe assim de onde parou, por todos os últimos pontos, a pessoa saiu dali mesmo que o celular não diga. */
const LEFT_M = 40;
/** As calorias somam de tantos em tantos segundos: menos que isso, a velocidade é mais ruído que passo. */
const LEG_MS = 15_000;
/** Trecho mais devagar que isso, em km/h, teve parada e não entra no ritmo médio em movimento. */
const MOVING_KMH = 1.5;
/** Em quantos metros a altura é suavizada. De bicicleta, os mesmos metros passam depressa demais para o balanço sumir. */
const REACH_M = 100;
const RIDE_REACH_M = 250;
/** Com menos alturas que isso, uma errada decidiria sozinha. */
const MIN_HEIGHTS = 3;
/** Sem notícia do GPS por mais que isso, ao reabrir o app, a corrida volta pausada. */
export const GAP_MS = 60_000;
/** Sem notícia por mais que isso, com o app aberto, a tela avisa. */
export const SILENT_MS = 15_000;
/** Menos que isso não vira ritmo: os primeiros metros dão números sem sentido. */
const MIN_PACE_M = 50;

export const newRun = (id: string, now: number, vibrate: boolean, kind: RunKind = 'run'): RunSession => ({
  id, kind, startedAt: now, endedAt: null, pauses: [], distanceM: 0, kms: [], last: null, seenAt: now, accuracy: null, interrupted: false, vibrate, recent: [], resting: false, gauged: false, effort: 0, spent: { ms: 0, m: 0 }, moved: { ms: 0, m: 0 }, climb: newClimb(), sea: null, saved: false,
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

const middle = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const center = (list: Fix[]) => {
  const mean = (get: (f: Fix) => number) => list.reduce((sum, f) => sum + get(f), 0) / list.length;
  return { lat: mean((f) => f.lat), lng: mean((f) => f.lng), at: mean((f) => f.at) };
};

/** Velocidade dos últimos segundos, ou `null` se ainda é cedo. Sem a do celular, vale o quanto a pessoa saiu do lugar, na média de vários pontos e com folga para o balanço. */
function pulse(recent: Fix[], gauged: boolean): number | null {
  if (recent.length < 4 || recent[recent.length - 1].at - recent[0].at < WATCH_MIN_MS) return null;
  if (gauged) return middle(recent.map((f) => Math.max(0, f.speed ?? 0)));
  const third = Math.ceil(recent.length / 3);
  const [a, b] = [center(recent.slice(0, third)), center(recent.slice(-third))];
  const slack = Math.min(middle(recent.map((f) => f.accuracy ?? 0)), MAX_ERROR_M) / 2;
  return Math.max(0, distanceM(a, b) - slack) / ((b.at - a.at) / 1000);
}

/** Onde a pessoa voltou a andar. O GPS pode ter escorregado enquanto ela estava parada, e esse pedaço não é caminho. */
function departure(recent: Fix[], gauged: boolean, stop: number): Fix {
  if (!gauged) return recent[Math.ceil(recent.length / 3)];
  let i = recent.length - 1;
  while (i > 0 && (recent[i - 1].speed ?? 0) >= stop) i--;
  return recent[i];
}

/**
 * Fecha o trecho das calorias até a hora `ms` da corrida: os metros dele vezes o gasto de cada metro naquele ritmo. Parada, não há metros nem calorias.
 * Em 15 segundos, o erro do GPS pesa na velocidade. Por isso o ritmo do trecho divide a conta com o ritmo médio em movimento.
 */
function spend(s: RunSession, ms: number): Pick<RunSession, 'effort' | 'spent' | 'moved'> {
  const [time, meters] = [ms - s.spent.ms, s.distanceM - s.spent.m];
  if (time <= 0) return { effort: s.effort, spent: s.spent, moved: s.moved };
  const speed = kmh(meters, time / 1000);
  const moved = speed >= MOVING_KMH ? { ms: s.moved.ms + time, m: s.moved.m + meters } : s.moved;
  const average = moved.ms > 0 ? kmh(moved.m, moved.ms / 1000) : speed;
  return { effort: s.effort + (meters > 0 ? meters * meterCost(s.kind, (speed + average) / 2) : 0), spent: { ms, m: s.distanceM }, moved };
}

/** A altura do meio dos últimos segundos: um salto do GPS fica de fora. */
function heightNow(recent: Fix[]): Height | null {
  const list = recent.flatMap((f) => (f.height ? [f.height] : []));
  if (list.length < MIN_HEIGHTS) return null;
  const errors = list.flatMap((h) => (h.error === null ? [] : [h.error]));
  return { m: middle(list.map((h) => h.m)), error: errors.length > 0 ? middle(errors) : null };
}

/** Junta à corrida os pontos novos do GPS. Devolve também os que entraram no percurso. */
export function record(session: RunSession, fixes: Fix[]): { session: RunSession; added: TrackPoint[] } {
  const s = { ...session, kms: [...session.kms] };
  const added: TrackPoint[] = [];
  const maxSpeed = s.kind === 'ride' ? MAX_RIDE_SPEED : s.kind === 'walk' || s.kind === 'hike' ? MAX_WALK_SPEED : MAX_SPEED;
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
      s.recent = [fix];
      s.resting = false;
      s.climb = level(s.climb);
      added.push(last ? { ...point, cut: true } : point);
      continue;
    }
    const active = activeMs(s, fix.at);
    if (active - s.spent.ms >= LEG_MS) Object.assign(s, spend(s, active));

    s.gauged ||= (fix.speed ?? 0) > 0;
    const before = s.recent.filter((f) => fix.at - f.at <= WATCH_MS);
    const near = before[before.length - 1];
    // Um salto do GPS não pode dizer que a pessoa andou.
    if (near && distanceM(near, fix) / ((fix.at - near.at) / 1000) > maxSpeed) continue;
    s.recent = [...before, fix];
    const speed = pulse(s.recent, s.gauged);
    const pace = s.kind === 'hike' || !s.gauged ? SLOW_PACE : PACE;
    let from = last;
    if (speed !== null && speed < pace.stop) s.resting = true;
    if (s.resting) {
      const gone = speed !== null && s.recent.every((f) => distanceM(last, f) > Math.max(LEFT_M, 2 * (f.accuracy ?? 0)));
      if (!gone && (speed === null || speed < pace.go)) continue;
      s.resting = false;
      const back = departure(s.recent, s.gauged, pace.stop);
      // Um escorregão do GPS passa pouco do erro dele. Mais longe que isso, foi caminho devagar, e conta desde a parada.
      if (!gone && back.at > last.at && distanceM(last, back) < 10 + 1.5 * (fix.accuracy ?? 0)) from = back;
      s.last = from;
    }

    const step = distanceM(from, fix);
    const still = fix.speed !== null && fix.speed >= 0 && fix.speed < Math.min(STILL_SPEED, pace.go);
    if (step < Math.max(still ? STILL_STEP_M : MIN_STEP_M, Math.min(fix.accuracy ?? 0, 20))) continue;
    if (step / ((fix.at - from.at) / 1000) > maxSpeed) continue;

    const began = activeMs(s, from.at);
    for (let next = (s.kms.length + 1) * 1000; next <= s.distanceM + step; next += 1000) {
      s.kms.push(Math.round(began + ((next - s.distanceM) / step) * (active - began)));
    }
    s.distanceM += step;
    const height = heightNow(s.recent);
    if (height) s.climb = climb(s.climb, height.m, height.error, step, s.kind === 'ride' ? RIDE_REACH_M : REACH_M);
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

/** Elevação ganha e média até aqui, ou `null` quando o celular não informa a altura. */
export const elevation = (s: RunSession) => elevationOf(s.climb, s.distanceM, s.sea);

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
  formatNumber(Math.floor(meters / 10) / 100, 2, 2);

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
  const ms = activeMs(s, s.endedAt ?? s.seenAt);
  // O fim entra na conta de calorias mesmo sem completar um trecho.
  const active = ms > 0 ? Math.round((spend(s, ms).effort / (ms / 1000)) * 1000) / 1000 : 0;
  const height = elevation(s);
  return {
    modality: 'run',
    title: `${RUN_KINDS[s.kind].label} de ${WEEKDAYS[startAt.getDay()]}`,
    startAt,
    durationS: Math.round(ms / 1000),
    calories: null,
    run: {
      kind: s.kind, distanceM: Math.round(s.distanceM), elevationM: height?.gain ?? null, splits: splits(s), ...(height && { altitudeM: height.mean }), ...(active > 0 && { active }),
    },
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
