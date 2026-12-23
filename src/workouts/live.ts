import type { Activity } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { findExercise, sameName, type Equipment } from './catalog.ts';
import { joinNames } from './describe.ts';
import { bestLoads, newForm, toActivity } from './form.ts';
import { MUSCLES } from './muscles.ts';

/** Treino ao vivo (docs/especificacao.md, seção 3): uma tabela por exercício, com uma linha por série. Lógica pura, sem tela nem banco. */

export type DoneSet = { reps: number; kg: number };

/** Uma linha da tabela. Antes de ser feita, mostra o que a pessoa pretende fazer. */
export type SetRow = DoneSet & {
  done: boolean;
  /** A pessoa mexeu nos números: eles não mudam mais sozinhos. */
  own?: boolean;
};

export type LiveItem = {
  name: string;
  sets: SetRow[];
  /** De quanto em quanto os botões do teclado mudam a carga. */
  step: number;
  /** Primeira vez no exercício: mudar uma linha muda também as de baixo. */
  fresh: boolean;
  /** A pessoa pulou. As séries já feitas continuam valendo, e dá para voltar nele. */
  skipped?: boolean;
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
  /** O último exercício em que a pessoa marcou uma série. */
  at: number;
  /** `left` é quanto falta, em milissegundos, com o descanso pausado. */
  rest: { endsAt: number; total: number; left?: number | null } | null;
  restS: number;
  /** Treino pausado desde quando. */
  pausedAt: number | null;
  /** Tempo parado que já não conta. */
  pausedMs: number;
  /** `pausedMs` na hora da última série: pausa depois dela não encurta o treino. */
  lastPausedMs: number;
  /** Última vez que a pessoa marcou algo ou disse que está treinando. */
  activeAt: number | null;
  /** Duração corrigida à mão no fim, em minutos. */
  minutes: number | null;
};

export const MAX_KG = 500;
export const MAX_REPS = 100;
export const MAX_SETS = 12;
const REST = { min: 15, max: 600 };
export const MAX_MINUTES = 600;
/** Sem marcar nada por este tempo, o app pergunta se ele conta. */
export const IDLE_MS = 20 * 60_000;

export const newSession = (id: string): LiveSession => ({
  id, planId: null, phase: 'list', title: '', startedAt: null, lastAt: null, items: [], at: 0, rest: null, restS: 60,
  pausedAt: null, pausedMs: 0, lastPausedMs: 0, activeAt: null, minutes: null,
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

/** A última vez que a pessoa fez o exercício. A lista vem da mais nova para a mais antiga. */
export function lastTime(history: Activity[], name: string): { at: Date; sets: DoneSet[] } | null {
  const key = sameName(name);
  const last = history.find((a) => a.sets.some((s) => sameName(s.exercise) === key));
  return last ? { at: last.startAt, sets: last.sets.filter((s) => sameName(s.exercise) === key).map((s) => ({ reps: s.reps, kg: s.weightKg })) } : null;
}

export const lastSets = (history: Activity[], name: string): DoneSet[] => lastTime(history, name)?.sets ?? [];

export const heaviest = (sets: DoneSet[]): DoneSet | undefined =>
  sets.reduce<DoneSet | undefined>((best, s) => (!best || s.kg > best.kg || (s.kg === best.kg && s.reps > best.reps) ? s : best), undefined);

/** Cada linha começa pela mesma série da última vez; sem histórico, por uma carga leve e três séries. `plan` é o que a ficha pede. */
export function newItem(name: string, history: Activity[], plan?: { sets: number; reps: number }): LiveItem {
  const start = START[findExercise(name)?.equipment ?? 'Outros'];
  const last = lastSets(history, name);
  const first = last[last.length - 1] ?? { kg: start.kg, reps: plan?.reps ?? 10 };
  const sets = Array.from({ length: Math.min(MAX_SETS, plan?.sets ?? (last.length || 3)) }, (_, i): SetRow => {
    const { kg, reps } = last[i] ?? first;
    return { kg: Math.min(MAX_KG, kg), reps: Math.min(MAX_REPS, Math.max(1, reps)), done: false };
  });
  // Quem usa 12 kg não quer botões de 2,5 em 2,5: o passo fica menor.
  const step = [start.step, 1, 0.5, 0.25].find((n) => sets.every((s) => fits(s.kg, n))) ?? 0.25;
  return { name: name.trim(), sets, step, fresh: last.length === 0 };
}

/** Como o treino era guardado antes da tabela. */
type OldItem = { name: string; target: number; done: DoneSet[]; kg: number; reps: number; step: number; skipped?: boolean };

/** Treino aberto antes de o app ser atualizado: as séries feitas continuam feitas. */
export function upgradeItem(item: LiveItem | OldItem): LiveItem {
  if ('sets' in item) return item;
  const { name, step, skipped, done, kg, reps, target } = item;
  const left = Array.from({ length: Math.max(0, target - done.length) }, () => ({ kg, reps, done: false }));
  return { name, step, skipped, fresh: false, sets: [...done.map((d) => ({ ...d, done: true })), ...left] };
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

const patchRow = (s: LiveSession, i: number, j: number, patch: Partial<SetRow>): LiveSession =>
  patchItem(s, i, { sets: s.items[i].sets.map((row, k) => (k === j ? { ...row, ...patch } : row)) });

export const madeSets = (item: LiveItem): SetRow[] => item.sets.filter((row) => row.done);

/** Muda os números de uma linha, feita ou não. */
export function setRow(s: LiveSession, i: number, j: number, { kg, reps }: Partial<DoneSet>): LiveSession {
  const item = s.items[i];
  if (!item?.sets[j]) return s;
  const patch = {
    ...(kg !== undefined && { kg: Math.min(MAX_KG, Math.max(0, Math.round(kg * 100) / 100)) }),
    ...(reps !== undefined && { reps: Math.min(MAX_REPS, Math.max(1, Math.round(reps))) }),
  };
  // Na primeira vez, as linhas de baixo acompanham, até a primeira já feita ou já mudada pela pessoa.
  const stop = item.sets.findIndex((row, k) => k > j && (!item.fresh || row.done || row.own));
  const sets = item.sets.map((row, k) => (k === j ? { ...row, ...patch, own: true } : k > j && (stop < 0 || k < stop) ? { ...row, ...patch } : row));
  return patchItem(s, i, { sets });
}

/** Mais uma série, igual à de cima. */
export function addRow(s: LiveSession, i: number): LiveSession {
  const sets = s.items[i]?.sets ?? [];
  return sets.length === 0 || sets.length >= MAX_SETS ? s : patchItem(s, i, { sets: [...sets, { ...sets[sets.length - 1], done: false }] });
}

/** A última linha pode sair, se não foi feita e não é a única. */
export const canRemoveRow = (item: LiveItem): boolean => item.sets.length > 1 && !item.sets[item.sets.length - 1].done;

export const removeRow = (s: LiveSession, i: number): LiveSession =>
  s.items[i] && canRemoveRow(s.items[i]) ? patchItem(s, i, { sets: s.items[i].sets.slice(0, -1) }) : s;

/** Exercício com série feita não sai: seria perder o que a pessoa já marcou. */
export function removeItem(s: LiveSession, i: number): LiveSession {
  if (!s.items[i] || madeSets(s.items[i]).length > 0) return s;
  const items = s.items.filter((_, j) => j !== i);
  // Lista esvaziada é outro treino: não conta mais para a ficha.
  const plan = items.length === 0 ? { planId: null, title: '' } : {};
  return { ...s, ...plan, items, at: Math.max(0, Math.min(items.length - 1, i < s.at ? s.at - 1 : s.at)) };
}

const isOpen = (item: LiveItem) => !item.skipped && item.sets.some((row) => !row.done);

/** O exercício atual, se ainda falta série; senão, o próximo com série por fazer. `null` quando acabou. */
export function nextIndex(s: LiveSession): number | null {
  for (let k = 0; k < s.items.length; k++) {
    const i = (s.at + k) % s.items.length;
    if (isOpen(s.items[i])) return i;
  }
  return null;
}

export const doneSets = (s: LiveSession) => s.items.reduce((sum, item) => sum + madeSets(item).length, 0);

/** Séries do treino. De um exercício pulado, só contam as feitas. */
export const allSets = (s: LiveSession) => s.items.reduce((sum, item) => sum + (item.skipped ? madeSets(item) : item.sets).length, 0);

/** Carga somada de tudo o que já foi feito. */
export const liveVolume = (s: LiveSession) => s.items.reduce((sum, item) => sum + madeSets(item).reduce((n, row) => n + row.kg * row.reps, 0), 0);

/** Voltar a um exercício pulado desfaz o pulo. */
export const goTo = (s: LiveSession, i: number): LiveSession =>
  s.items[i] ? { ...patchItem(s, i, { skipped: false }), phase: 'live', at: i } : s;

/** Começa ou volta ao treino. */
export function start(s: LiveSession, now: number): LiveSession {
  const next = nextIndex(s);
  return next === null ? s : { ...goTo(s, next), startedAt: s.startedAt ?? now, activeAt: now };
}

/** O que muda sempre que uma série é marcada. A duração corrigida à mão deixa de valer. */
const marked = (s: LiveSession, now: number) => ({ lastAt: now, lastPausedMs: s.pausedMs, activeAt: now, minutes: null });

/** Marca a série como feita, em qualquer ordem, e começa o descanso; tocar de novo desmarca. Depois da última do treino não há descanso. */
export function toggleRow(s: LiveSession, i: number, j: number, now: number): LiveSession {
  const row = s.items[i]?.sets[j];
  if (!row || s.pausedAt !== null) return s;
  if (row.done) return { ...patchRow(s, i, j, { done: false, own: true }), rest: null, activeAt: now, minutes: null };
  const next = { ...patchRow(patchItem(s, i, { skipped: false }), i, j, { done: true }), ...marked(s, now), at: i };
  return { ...next, rest: nextIndex(next) === null ? null : { endsAt: now + s.restS * 1000, total: s.restS } };
}

/** Séries feitas sem marcar na hora: marca todas as que faltam no exercício, com os números que estão nas linhas. */
export function markAll(s: LiveSession, i: number, now: number): LiveSession {
  if (!s.items[i] || s.pausedAt !== null || !s.items[i].sets.some((row) => !row.done)) return s;
  return { ...patchItem(s, i, { sets: s.items[i].sets.map((row) => ({ ...row, done: true })), skipped: false }), ...marked(s, now), at: i, rest: null };
}

export const endRest = (s: LiveSession): LiveSession => ({ ...s, rest: null });

/** Quanto descansar entre as séries, daqui para a frente. */
export const setRest = (s: LiveSession, seconds: number): LiveSession => ({ ...s, restS: Math.min(REST.max, Math.max(REST.min, seconds)) });

/** Muda este descanso e os próximos. */
export function changeRest(s: LiveSession, seconds: number, now: number): LiveSession {
  if (!s.rest) return s;
  const restS = Math.min(REST.max, Math.max(REST.min, s.restS + seconds));
  if (typeof s.rest.left === 'number') {
    const left = Math.max(0, s.rest.left + (restS - s.restS) * 1000);
    return { ...s, restS, rest: { ...s.rest, left, total: Math.max(restS, left / 1000) } };
  }
  const endsAt = Math.max(now, s.rest.endsAt + (restS - s.restS) * 1000);
  return { ...s, restS, rest: { endsAt, total: Math.max(restS, (endsAt - now) / 1000) } };
}

/** Para só o descanso. O tempo de treino continua contando. */
export const pauseRest = (s: LiveSession, now: number): LiveSession =>
  s.rest && typeof s.rest.left !== 'number' ? { ...s, rest: { ...s.rest, left: Math.max(0, s.rest.endsAt - now) } } : s;

export const resumeRest = (s: LiveSession, now: number): LiveSession =>
  s.rest && typeof s.rest.left === 'number' ? { ...s, rest: { ...s.rest, endsAt: now + s.rest.left, left: null } } : s;

/** Para o relógio do treino, e o do descanso junto. */
export const pause = (s: LiveSession, now: number): LiveSession =>
  s.startedAt === null || s.pausedAt !== null ? s : { ...pauseRest(s, now), pausedAt: now };

export const resume = (s: LiveSession, now: number): LiveSession =>
  s.pausedAt === null ? s : { ...resumeRest(s, now), pausedAt: null, pausedMs: s.pausedMs + Math.max(0, now - s.pausedAt), activeAt: now };

/** Tempo de treino, sem o que ficou parado. */
export const elapsedMs = (s: LiveSession, now: number): number =>
  s.startedAt === null ? 0 : Math.max(0, (s.pausedAt ?? now) - s.startedAt - s.pausedMs);

/** Há quanto tempo a pessoa não marca nada, em milissegundos. Pausado ou ainda não começado, zero. */
export const idleMs = (s: LiveSession, now: number): number =>
  s.startedAt === null || s.pausedAt !== null || s.phase === 'end' ? 0 : Math.max(0, now - (s.activeAt ?? s.lastAt ?? s.startedAt));

/** Resposta a "descontar esse tempo?". */
export const settleIdle = (s: LiveSession, discount: boolean, now: number): LiveSession => ({
  ...s, pausedMs: s.pausedMs + (discount ? idleMs(s, now) : 0), activeAt: now,
});

/** Pular por hoje. O que já foi feito no exercício continua valendo. */
export function skipItem(s: LiveSession, i: number, now: number): LiveSession {
  if (!s.items[i] || !isOpen(s.items[i])) return s;
  const next = { ...patchItem(s, i, { skipped: true }), activeAt: now };
  return nextIndex(next) === null ? { ...next, rest: null } : next;
}

/** Tem outro exercício por fazer além deste. */
export const canDefer = (s: LiveSession, i: number): boolean => isOpen(s.items[i]) && s.items.some((item, k) => k !== i && isOpen(item));

/** Aparelho ocupado: o exercício vai para o fim da fila. */
export function deferItem(s: LiveSession, i: number, now: number): LiveSession {
  if (!s.items[i] || !canDefer(s, i)) return s;
  const items = [...s.items.filter((_, k) => k !== i), s.items[i]];
  const at = s.at > i ? s.at - 1 : s.at === i && i === items.length - 1 ? 0 : s.at;
  return { ...s, items, at, activeAt: now };
}

/**
 * Muda o exercício de lugar. O que a pessoa está fazendo continua sendo o da vez, com duas exceções: se ele mesmo desceu, a vez
 * é de quem ficou no lugar; e se outro foi posto na frente dele, é esse que ela quer fazer agora.
 */
export function moveItem(s: LiveSession, from: number, to: number, now: number): LiveSession {
  if (from === to || !s.items[from] || !s.items[to]) return s;
  const items = s.items.filter((_, k) => k !== from);
  items.splice(to, 0, s.items[from]);
  const current = nextIndex(s) ?? s.at;
  const at =
    from === current || (from > current && to <= current && isOpen(s.items[from]))
      ? Math.min(from, to)
      : current - (from < current ? 1 : 0) + (to <= current - (from < current ? 1 : 0) ? 1 : 0);
  return { ...s, items, at, activeAt: now };
}

export const finish = (s: LiveSession): LiveSession => (doneSets(s) > 0 ? { ...s, phase: 'end', rest: null } : s);

/** Mais pesado do que todos os treinos anteriores e do que já foi feito hoje. A primeira vez no exercício não conta. */
export function isRecord(s: LiveSession, name: string, kg: number, history: Activity[]): boolean {
  const key = sameName(name);
  const best = bestLoads(history).get(key);
  if (best === undefined) return false;
  return kg > Math.max(best, ...s.items.filter((i) => sameName(i.name) === key).flatMap((i) => madeSets(i).map((d) => d.kg)));
}

/** "Peito e tríceps", pelos músculos dos exercícios. Vazio quando nenhum está no catálogo. */
export function muscleTitle(names: string[]): string {
  const muscles = names.map((n) => findExercise(n)?.primary).filter((m) => m !== undefined);
  return joinNames([...new Set(muscles)].slice(0, 3).map((m) => MUSCLES[m]));
}

export const defaultTitle = (s: LiveSession): string => muscleTitle(s.items.filter((i) => madeSets(i).length > 0).map((i) => i.name)) || 'Treino de musculação';

/** Duração em segundos: a corrigida à mão ou a do relógio, do começo até a última série. */
export function durationOf(s: LiveSession): number {
  if (s.minutes !== null) return s.minutes * 60;
  const end = s.lastAt ?? s.startedAt ?? 0;
  const worked = end - (s.startedAt ?? end) - s.lastPausedMs;
  return Math.min(MAX_MINUTES * 60, Math.max(60, Math.round(worked / 1000)));
}

export const setMinutes = (s: LiveSession, minutes: number): LiveSession => ({ ...s, minutes: Math.min(MAX_MINUTES, Math.max(1, minutes)) });

/** Só chame com pelo menos uma série feita. */
export function sessionActivity(s: LiveSession, history: Activity[]): Omit<Activity, 'id'> {
  const end = new Date(s.lastAt ?? s.startedAt ?? 0);
  const durationS = durationOf(s);
  // Ligou o app atrasado e aumentou a duração: o treino começou antes do relógio.
  const extra = Math.max(0, durationS - durationOf({ ...s, minutes: null }));
  const startAt = new Date((s.startedAt ?? end.getTime()) - extra * 1000);
  const activity = toActivity(
    {
      ...newForm('gym', s.id, end),
      title: s.title.trim() || defaultTitle(s),
      minutes: String(Math.ceil(durationS / 60)),
      exercises: s.items.map((i) => ({ name: i.name, sets: madeSets(i).map((d) => ({ reps: String(d.reps), kg: String(d.kg) })) })),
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
