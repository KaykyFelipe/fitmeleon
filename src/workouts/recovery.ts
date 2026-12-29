import type { Activity } from '../profile/types.ts';
import { worked } from './body-paint.ts';
import { count } from './describe.ts';
import { MUSCLE_IDS, type Muscle } from './muscles.ts';
import { kindOf } from './run-kinds.ts';

/**
 * "O que treinar", na Evolução: o cansaço de cada músculo e os que estão em falta (docs/especificacao.md, seção 3).
 * É uma estimativa pelo que a pessoa registrou, não uma medida do corpo.
 */

/** Fadigado, em recuperação, recuperado e enfraquecido, nesta ordem na legenda. */
export const STATES = ['tired', 'recovering', 'ready', 'weak'] as const;
export type State = (typeof STATES)[number];
export const STATE_NAMES: Record<State, string> = { tired: 'Fadigado', recovering: 'Em recuperação', ready: 'Recuperado', weak: 'Enfraquecido' };

export type Recovery = {
  state: State;
  /** Fim do último treino que contou para o músculo. */
  lastAt: Date | null;
  /** Descanso recomendado depois dele, em horas, e quanto ainda falta. */
  restH: number;
  leftH: number;
};
export type Recoveries = Map<Muscle, Recovery>;

/** Os grandes vêm antes na dica, nesta ordem. */
const BIG: Muscle[] = ['quads', 'back', 'chest', 'hamstrings', 'glutes', 'lowerBack'];
const SMALL: Muscle[] = ['shoulders', 'abs', 'triceps', 'biceps', 'calves', 'traps', 'forearms', 'adductors'];
const ORDER = [...BIG, ...SMALL];
/** Descanso depois de um treino cheio: de 48 a 72 horas, conforme o tamanho do músculo. */
const fullRest = (m: Muscle) => (BIG.includes(m) ? 72 : 48);
/** Quanto trabalho num treino só já pede o descanso cheio: séries, metros ou treinos. Menos que isso pede menos, na proporção. */
const FULL = { gym: 6, run: 10_000, crossfit: 1, home: 1.5, sport: 1 };
/** Andar cansa bem menos que correr a mesma distância. */
const WALK = 0.25;
/** Abaixo disto o músculo só ajudou de leve: não cansa nem conta como treinado. */
const TOO_LITTLE = 0.15;
/** A recomendação é treinar cada músculo duas vezes por semana. Uma semana inteira sem nada já é falta. */
const WEAK_H = 7 * 24;
const TIPS = 3;
const HOUR = 3_600_000;

const endOf = (a: Activity) => a.startAt.getTime() + a.durationS * 1000;

export function recoveryOf(activities: Activity[], now: Date): Recoveries {
  const last = new Map<Muscle, { at: number; restH: number }>();
  const past = activities.filter((a) => a.startAt <= now).sort((a, b) => endOf(a) - endOf(b));
  for (const a of past) {
    const at = Math.min(endOf(a), now.getTime());
    const ease = a.modality === 'run' && kindOf(a) === 'walk' ? WALK : 1;
    for (const [m, { effort }] of worked(a)) {
      const load = (effort * ease) / FULL[a.modality];
      if (load < TOO_LITTLE) continue;
      const before = last.get(m);
      // Treinar antes da hora soma o que ainda faltava descansar.
      const owed = before ? Math.max(0, before.restH - (at - before.at) / HOUR) : 0;
      last.set(m, { at, restH: Math.min(fullRest(m), owed + Math.min(1, load) * fullRest(m)) });
    }
  }
  return new Map(
    MUSCLE_IDS.map((m): [Muscle, Recovery] => {
      const work = last.get(m);
      if (!work) return [m, { state: 'weak', lastAt: null, restH: fullRest(m), leftH: 0 }];
      const passed = (now.getTime() - work.at) / HOUR;
      const state = passed >= WEAK_H ? 'weak' : passed >= work.restH ? 'ready' : passed >= work.restH / 2 ? 'recovering' : 'tired';
      return [m, { state, lastAt: new Date(work.at), restH: work.restH, leftH: Math.max(0, work.restH - passed) }];
    }),
  );
}

const place = (m: Muscle) => ORDER.indexOf(m);
const since = (r: Recovery) => r.lastAt?.getTime() ?? 0;

/** Até três músculos para treinar agora: primeiro os que estão em falta, dos grandes para os pequenos; depois os que descansaram há mais tempo. */
export function toTrain(all: Recoveries): Muscle[] {
  const of = (state: State) => [...all].filter(([, r]) => r.state === state);
  const weak = of('weak').sort(([a, ra], [b, rb]) => Number(BIG.includes(b)) - Number(BIG.includes(a)) || since(ra) - since(rb) || place(a) - place(b));
  const ready = of('ready').sort(([a, ra], [b, rb]) => since(ra) - since(rb) || place(a) - place(b));
  return [...weak, ...ready].slice(0, TIPS).map(([m]) => m);
}

/** Quem termina de descansar primeiro. */
export function nextReady(all: Recoveries): Muscle | null {
  return [...all].filter(([, r]) => r.leftH > 0).sort(([, a], [, b]) => a.leftH - b.leftH)[0]?.[0] ?? null;
}

/** "8 h", "3 dias" ou "1 dia e 12 h". O número não se separa da unidade na quebra de linha. */
export function timeText(hours: number): string {
  const h = Math.round(hours);
  if (h < 1) return 'menos de 1 h';
  const days = Math.floor(h / 24);
  return [days > 0 && count(days, 'dia', 'dias').replace(' ', '\u00a0'), h % 24 > 0 && `${h % 24}\u00a0h`].filter(Boolean).join(' e ');
}

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
function ago(date: Date, now: Date): string {
  const days = Math.round((midnight(now) - midnight(date)) / (24 * HOUR));
  return days <= 0 ? 'hoje' : days === 1 ? 'ontem' : `há ${days} dias`;
}

/** Por que treinar este músculo, embaixo do nome dele na dica. */
export function reasonText({ state, lastAt }: Recovery, now: Date): string {
  if (!lastAt) return 'Ainda não treinou';
  return state === 'weak' ? `Sem treino ${ago(lastAt, now)}` : `Já descansou, último treino ${ago(lastAt, now)}`;
}

/** O músculo tocado no desenho: quando treinou e quanto descanso ele pede. */
export function detailText({ state, lastAt, restH, leftH }: Recovery, now: Date): string {
  if (!lastAt) return 'Ainda não aparece em nenhum treino seu. Pode treinar.';
  if (state === 'weak') return `Sem treino ${ago(lastAt, now)}. Pode treinar.`;
  if (state === 'ready') return `Treinou ${ago(lastAt, now)}. Já descansou e pode treinar.`;
  const left = timeText(leftH);
  return `Treinou ${ago(lastAt, now)}. Descanso de ${timeText(restH)}, ${/^(1\s|menos)/.test(left) ? 'falta' : 'faltam'} ${left}.`;
}
