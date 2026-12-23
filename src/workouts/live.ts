import type { Activity } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { findExercise, sameName, type Equipment } from './catalog.ts';
import { joinNames } from './describe.ts';
import { bestLoads, newForm, toActivity } from './form.ts';
import { MUSCLES } from './muscles.ts';

/** Treino ao vivo (docs/especificacao.md, seção 3): um exercício por vez. Lógica pura, sem tela nem banco. */

export type DoneSet = { reps: number; kg: number };

export type LiveItem = {
  name: string;
  /** Quantas séries a pessoa pretende fazer. */
  target: number;
  done: DoneSet[];
  /** O que está marcado nas réguas. */
  kg: number;
  reps: number;
  /** De quanto em quanto a régua de carga anda. */
  step: number;
};

export type LiveSession = {
  /** Salvar duas vezes grava no mesmo lugar, sem duplicar. */
  id: string;
  /** Ficha que montou o treino, se foi uma. */
  planId: string | null;
  phase: 'list' | 'live' | 'end';
  title: string;
  startedAt: number | null;
  /** Quando a última série foi fechada: é o fim do treino. */
  lastAt: number | null;
  items: LiveItem[];
  at: number;
  rest: { endsAt: number; total: number } | null;
  restS: number;
};

export const MAX_KG = 500;
export const MAX_REPS = 100;
export const MAX_SETS = 12;
const REST = { min: 15, max: 600 };
const MAX_SECONDS = 600 * 60;

export const newSession = (id: string): LiveSession => ({
  id, planId: null, phase: 'list', title: '', startedAt: null, lastAt: null, items: [], at: 0, rest: null, restS: 60,
});

const START: Record<Equipment, { kg: number; step: number }> = {
  Barra: { kg: 20, step: 2.5 },
  Halteres: { kg: 5, step: 1 },
  Polia: { kg: 5, step: 2.5 },
  Máquina: { kg: 5, step: 2.5 },
  'Peso do corpo': { kg: 0, step: 2.5 },
  Outros: { kg: 5, step: 1 },
};

const fits = (kg: number, step: number) => Math.abs(kg / step - Math.round(kg / step)) < 1e-6;

/** Séries da última vez que a pessoa fez o exercício. A lista vem da mais nova para a mais antiga. */
export function lastSets(history: Activity[], name: string): DoneSet[] {
  const key = sameName(name);
  const last = history.find((a) => a.sets.some((s) => sameName(s.exercise) === key));
  return (last?.sets ?? []).filter((s) => sameName(s.exercise) === key).map((s) => ({ reps: s.reps, kg: s.weightKg }));
}

export const heaviest = (sets: DoneSet[]): DoneSet | undefined =>
  sets.reduce<DoneSet | undefined>((best, s) => (!best || s.kg > best.kg || (s.kg === best.kg && s.reps > best.reps) ? s : best), undefined);

/** Começa pelo que a pessoa fez da última vez; sem histórico, por uma carga leve e três séries. */
export function newItem(name: string, history: Activity[]): LiveItem {
  const start = START[findExercise(name)?.equipment ?? 'Outros'];
  const last = lastSets(history, name);
  const kg = Math.min(MAX_KG, last[0]?.kg ?? start.kg);
  // 12 kg não cabe numa régua de 2,5 em 2,5: ela fica mais fina em vez de mudar a carga da pessoa.
  const step = [start.step, 1, 0.5, 0.25].find((s) => fits(kg, s)) ?? 0.01;
  return {
    name: name.trim(), target: Math.min(MAX_SETS, last.length || 3), done: [], kg, step,
    reps: Math.min(MAX_REPS, last[0]?.reps ?? 10),
  };
}

export const addItems = (s: LiveSession, names: string[], history: Activity[]): LiveSession => ({
  ...s, items: [...s.items, ...names.filter((n) => n.trim()).map((n) => newItem(n, history))],
});

/** Exercícios do último treino de academia, na ordem em que foram feitos. */
export function lastWorkout(history: Activity[]): { activity: Activity; names: string[] } | null {
  const activity = history.find((a) => a.modality === 'gym' && a.sets.length > 0);
  if (!activity) return null;
  const names = new Map(activity.sets.map((s) => [sameName(s.exercise), s.exercise]));
  return { activity, names: [...names.values()] };
}

const patchItem = (s: LiveSession, i: number, patch: Partial<LiveItem>): LiveSession => ({
  ...s, items: s.items.map((item, j) => (j === i ? { ...item, ...patch } : item)),
});

export const setDial = (s: LiveSession, patch: { kg?: number; reps?: number }) => patchItem(s, s.at, patch);

/** Nunca menos do que o que já foi feito. */
export const setTarget = (s: LiveSession, i: number, target: number) =>
  patchItem(s, i, { target: Math.min(MAX_SETS, Math.max(1, s.items[i].done.length, target)) });

/** Exercício com série feita não sai: seria perder o que a pessoa já marcou. */
export function removeItem(s: LiveSession, i: number): LiveSession {
  if (!s.items[i] || s.items[i].done.length > 0) return s;
  const items = s.items.filter((_, j) => j !== i);
  // Lista esvaziada é outro treino: não conta mais para a ficha.
  const plan = items.length === 0 ? { planId: null, title: '' } : {};
  return { ...s, ...plan, items, at: Math.max(0, Math.min(items.length - 1, i < s.at ? s.at - 1 : s.at)) };
}

const isOpen = (item: LiveItem) => item.done.length < item.target;

/** O exercício atual, se ainda falta série; senão, o próximo com série por fazer. `null` quando acabou. */
export function nextIndex(s: LiveSession): number | null {
  for (let k = 0; k < s.items.length; k++) {
    const i = (s.at + k) % s.items.length;
    if (isOpen(s.items[i])) return i;
  }
  return null;
}

export const doneSets = (s: LiveSession) => s.items.reduce((sum, item) => sum + item.done.length, 0);

export const goTo = (s: LiveSession, i: number): LiveSession => (s.items[i] ? { ...s, phase: 'live', at: i, rest: null } : s);

/** Começa ou volta ao treino. */
export function start(s: LiveSession, now: number): LiveSession {
  const next = nextIndex(s);
  return next === null ? s : { ...goTo(s, next), startedAt: s.startedAt ?? now };
}

/** Fecha a série com o que está nas réguas. O descanso começa; depois da última série, o treino termina. */
export function closeSet(s: LiveSession, now: number): LiveSession {
  const item = s.items[s.at];
  if (!item || s.rest || item.done.length >= MAX_SETS) return s;
  const done = [...item.done, { reps: item.reps, kg: item.kg }];
  const next = { ...patchItem(s, s.at, { done, target: Math.max(item.target, done.length) }), lastAt: now };
  return nextIndex(next) === null ? { ...next, phase: 'end' } : { ...next, rest: { endsAt: now + s.restS * 1000, total: s.restS } };
}

export const undoSet = (s: LiveSession) => patchItem(s, s.at, { done: s.items[s.at].done.slice(0, -1) });

/** Só agora a tela troca de exercício, para a pessoa ver a série marcada antes do descanso. */
export const endRest = (s: LiveSession): LiveSession => ({ ...s, rest: null, at: nextIndex(s) ?? s.at });

/** Muda este descanso e os próximos. */
export function changeRest(s: LiveSession, seconds: number, now: number): LiveSession {
  if (!s.rest) return s;
  const restS = Math.min(REST.max, Math.max(REST.min, s.restS + seconds));
  const endsAt = Math.max(now, s.rest.endsAt + (restS - s.restS) * 1000);
  return { ...s, restS, rest: { endsAt, total: Math.max(restS, (endsAt - now) / 1000) } };
}

export const finish = (s: LiveSession): LiveSession => (doneSets(s) > 0 ? { ...s, phase: 'end', rest: null } : s);

/** Mais pesado do que todos os treinos anteriores e do que já foi feito hoje. A primeira vez no exercício não conta. */
export function isRecord(s: LiveSession, name: string, kg: number, history: Activity[]): boolean {
  const key = sameName(name);
  const best = bestLoads(history).get(key);
  if (best === undefined) return false;
  return kg > Math.max(best, ...s.items.filter((i) => sameName(i.name) === key).flatMap((i) => i.done.map((d) => d.kg)));
}

/** "Peito e tríceps", pelos músculos dos exercícios. Vazio quando nenhum está no catálogo. */
export function muscleTitle(names: string[]): string {
  const muscles = names.map((n) => findExercise(n)?.primary).filter((m) => m !== undefined);
  return joinNames([...new Set(muscles)].slice(0, 3).map((m) => MUSCLES[m]));
}

export const defaultTitle = (s: LiveSession): string => muscleTitle(s.items.filter((i) => i.done.length > 0).map((i) => i.name)) || 'Treino de musculação';

/** Só chame com pelo menos uma série feita. */
export function sessionActivity(s: LiveSession, history: Activity[]): Omit<Activity, 'id'> {
  const end = new Date(s.lastAt ?? s.startedAt ?? 0);
  const startAt = new Date(s.startedAt ?? end);
  const durationS = Math.min(MAX_SECONDS, Math.max(60, Math.round((end.getTime() - startAt.getTime()) / 1000)));
  const activity = toActivity(
    {
      ...newForm('gym', s.id, end),
      title: s.title.trim() || defaultTitle(s),
      minutes: String(Math.ceil(durationS / 60)),
      exercises: s.items.map((i) => ({ name: i.name, sets: i.done.map((d) => ({ reps: String(d.reps), kg: String(d.kg) })) })),
    },
    history,
    end,
  );
  // A pessoa treinou com o relógio ligado: vale o horário exato, não o arredondado do registro à mão.
  return { ...activity, startAt, durationS, planId: s.planId };
}

export const BAR_KG = 20;
export const PLATES = [20, 15, 10, 5, 2.5, 1.25] as const;

/** Anilhas de cada lado de uma barra de 20 kg, da maior para a menor. `left` é o que não dá para montar com elas. */
export function platesFor(kg: number): { plates: number[]; left: number } {
  let side = Math.max(0, (kg - BAR_KG) / 2);
  const plates: number[] = [];
  for (const p of PLATES)
    while (side >= p - 1e-6) {
      plates.push(p);
      side -= p;
    }
  return { plates, left: Math.round(side * 100) / 100 };
}

/** "12:37" ou "1:02:37". */
export function clockText(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(total / 3600);
  const m = Math.floor(total / 60) % 60;
  return h ? `${h}:${two(m)}:${two(total % 60)}` : `${m}:${two(total % 60)}`;
}
