import type { Activity, Cardio } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { CARDIO_METERS, CARDIO_MINUTES, clampMinutes, lastCardio, minutesText, partsOf } from './cardio.ts';
import { findExercise, isCardio, sameName, type Equipment } from './catalog.ts';
import { blockAt, blocksOf, canJoin, fromBlocks, MAX_DROPS, seriesAt, seriesOf, spliced } from './combos.ts';
import { count, joinNames } from './describe.ts';
import { bestLoads, newForm, toActivity } from './form.ts';
import { MUSCLES } from './muscles.ts';

/** Treino ao vivo (docs/especificacao.md, seção 3): uma tabela por exercício, com uma linha por série. Lógica pura, sem tela nem banco. */

export type DoneSet = {
  reps: number;
  kg: number;
  /** Drop-set: baixou a carga e seguiu, sem descansar. É a mesma série da linha de cima. */
  drop?: boolean;
};

/** Uma linha da tabela. Antes de ser feita, mostra o que a pessoa pretende fazer. */
export type SetRow = DoneSet & {
  done: boolean;
  /** A pessoa mexeu nos números: eles não mudam mais sozinhos. */
  own?: boolean;
};

/** O relógio de um cardio. O tempo corre de `since` até agora, e `ms` é o que já tinha corrido antes. */
export type Timer = {
  /** Quanto a pessoa quer fazer. Passar disso continua contando. */
  goalS: number;
  /** Distância que a ficha pede, se pede. */
  goalM: number | null;
  ms: number;
  since: number | null;
  /** O treino foi pausado com ele correndo: volta a correr junto. */
  held?: boolean;
  /** Distância feita, se a pessoa informou. */
  meters: number | null;
};

export type LiveItem = {
  name: string;
  /** No cardio, uma linha só, que diz se ele foi feito. */
  sets: SetRow[];
  cardio?: Timer;
  /** De quanto em quanto os botões do teclado mudam a carga. */
  step: number;
  /** Primeira vez no exercício: mudar uma linha muda também as de baixo. */
  fresh: boolean;
  /** A pessoa pulou. As séries já feitas continuam valendo, e dá para voltar nele. */
  skipped?: boolean;
  /** Bi-set: uma série deste logo depois de uma do exercício de cima. */
  joined?: boolean;
  /** O exercício da ficha que este substituiu. */
  from?: string;
  /** Quantas vezes uma série saiu ou voltou: quem desenha a tabela sabe que as linhas já são outras. */
  cuts?: number;
};

/** Uma linha do treino, pelo lugar do exercício e o dela nele. */
export type Place = { item: number; row: number };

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
  /** O que fazer agora, sem descansar: a carga mais baixa do drop-set ou o outro exercício do bi-set. */
  go: Place | null;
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
export const REST = { min: 15, max: 600 };
export const MAX_MINUTES = 600;
/** Sem marcar nada por este tempo, o app pergunta se ele conta. */
export const IDLE_MS = 20 * 60_000;

export const newSession = (id: string): LiveSession => ({
  id, planId: null, phase: 'list', title: '', startedAt: null, lastAt: null, items: [], at: 0, rest: null, restS: 60, go: null,
  pausedAt: null, pausedMs: 0, lastPausedMs: 0, activeAt: null, minutes: null,
});

const START: Record<Equipment, { kg: number; step: number }> = {
  Barra: { kg: 20, step: 2.5 },
  Halteres: { kg: 5, step: 1 },
  Polia: { kg: 5, step: 2.5 },
  Máquina: { kg: 5, step: 2.5 },
  Smith: { kg: 10, step: 2.5 },
  Kettlebell: { kg: 8, step: 2 },
  Elástico: { kg: 0, step: 1 },
  'Peso do corpo': { kg: 0, step: 2.5 },
  Outros: { kg: 5, step: 1 },
};

const fits = (kg: number, step: number) => Math.abs(kg / step - Math.round(kg / step)) < 1e-6;

/** A última vez que a pessoa fez o exercício. A lista vem da mais nova para a mais antiga. */
export function lastTime(history: Activity[], name: string): { at: Date; sets: DoneSet[] } | null {
  const key = sameName(name);
  const last = history.find((a) => a.sets.some((s) => sameName(s.exercise) === key));
  return last ? { at: last.startAt, sets: last.sets.filter((s) => sameName(s.exercise) === key).map((s) => ({ reps: s.reps, kg: s.weightKg, ...(s.drop && { drop: true }) })) } : null;
}

export const lastSets = (history: Activity[], name: string): DoneSet[] => lastTime(history, name)?.sets ?? [];

/** Uma linha da tabela da ficha. `kg` vazio: a série ainda não foi feita. */
export type PastRow = { series: number; drop: boolean; kg: number | null; reps: number };

/** As séries da ficha com a carga e as repetições da última vez. A série que ainda não foi feita traz só as repetições que a ficha pede. */
export function pastRows(plan: { sets: number; reps: number }, last: DoneSet[]): PastRow[] {
  const done = seriesOf(last);
  return Array.from({ length: Math.max(plan.sets, done.length) }, (_, i): PastRow[] =>
    done[i] ? done[i].map(({ kg, reps }, k) => ({ series: i + 1, drop: k > 0, kg, reps })) : [{ series: i + 1, drop: false, kg: null, reps: plan.reps }],
  ).flat();
}

export const heaviest = (sets: DoneSet[]): DoneSet | undefined =>
  sets.reduce<DoneSet | undefined>((best, s) => (!best || s.kg > best.kg || (s.kg === best.kg && s.reps > best.reps) ? s : best), undefined);

/** Quanto a carga baixa no drop-set. */
const DROP = 0.8;

/** 20% mais leve, em um peso que dá para montar. As repetições são só um palpite: no drop-set, a pessoa vai até onde der. */
function lowered({ kg, reps }: DoneSet, step: number): DoneSet {
  const less = Math.min(Math.round((kg * DROP) / step) * step, kg - step);
  return { kg: Math.max(0, Math.round(less * 100) / 100), reps, drop: true };
}

/**
 * Cada linha começa pela mesma série da última vez; sem histórico, por uma carga leve e três séries. `plan` é o que a ficha pede;
 * `drops` diz quantas vezes a carga baixa em cada série.
 */
export function newItem(name: string, history: Activity[], plan?: { sets: number; reps: number; drops?: number[]; minutes?: number; meters?: number }): LiveItem {
  if (plan ? plan.minutes !== undefined : isCardio(name)) {
    const last = lastCardio(history, name);
    const minutes = clampMinutes(plan?.minutes ?? (last ? last.cardio.durationS / 60 : CARDIO_MINUTES.start));
    return { name: name.trim(), sets: [{ kg: 0, reps: 1, done: false }], step: 1, fresh: last === null, cardio: { goalS: minutes * 60, goalM: plan?.meters || null, ms: 0, since: null, meters: null } };
  }
  const start = START[findExercise(name)?.equipment ?? 'Outros'];
  const last = seriesOf(lastSets(history, name));
  const first = last[last.length - 1]?.[0] ?? { kg: start.kg, reps: plan?.reps ?? 10 };
  const known = Array.from({ length: Math.min(MAX_SETS, plan?.sets ?? (last.length || 3)) }, (_, i) => {
    const serie = last[i] ?? [first];
    return plan ? serie.slice(0, 1 + (plan.drops?.[i] ?? 0)) : serie;
  });
  // Quem usa 12 kg não quer botões de 2,5 em 2,5: o passo fica menor.
  const step = [start.step, 1, 0.5, 0.25].find((n) => known.flat().every((s) => fits(s.kg, n))) ?? 0.25;
  const sets = known.flatMap((serie, i) => {
    const rows = [...serie];
    while (rows.length < 1 + Math.min(MAX_DROPS, plan?.drops?.[i] ?? 0)) rows.push(lowered(rows[rows.length - 1], step));
    return rows.map(({ kg, reps }, k): SetRow => ({
      kg: Math.min(MAX_KG, kg), reps: Math.min(MAX_REPS, Math.max(1, reps)), done: false, ...(k > 0 && { drop: true }),
    }));
  });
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
  const activity = history.find((a) => a.modality === 'gym' && (a.sets.length > 0 || (a.cardio ?? []).length > 0));
  if (!activity) return null;
  const seen = new Set<string>();
  // O mesmo aparelho no começo e no fim são dois cardios.
  const parts = partsOf(activity).filter(({ name, cardio }) => cardio || (!seen.has(sameName(name)) && seen.add(sameName(name))));
  return { activity, names: parts.map((p) => p.name) };
}

/** Repete um treino, com os exercícios que foram feitos juntos. */
export function repeatWorkout(s: LiveSession, { activity, names }: { activity: Activity; names: string[] }, history: Activity[]): LiveSession {
  const tied = new Set(activity.sets.filter((x) => x.joined).map((x) => sameName(x.exercise)));
  const items = names.map((n, i): LiveItem => ({ ...newItem(n, history), ...(i > 0 && tied.has(sameName(n)) && { joined: true }) }));
  return { ...s, items: [...s.items, ...items] };
}

const patchItem = (s: LiveSession, i: number, patch: Partial<LiveItem>): LiveSession => ({
  ...s, items: s.items.map((item, j) => (j === i ? { ...item, ...patch } : item)),
});

const patchRow = (s: LiveSession, i: number, j: number, patch: Partial<SetRow>): LiveSession =>
  patchItem(s, i, { sets: s.items[i].sets.map((row, k) => (k === j ? { ...row, ...patch } : row)) });

/** As linhas feitas, com as do drop-set. */
export const madeSets = (item: LiveItem): SetRow[] => item.sets.filter((row) => row.done);

/** "Série 4", "Drop-set da série 4" */
export function rowName(item: LiveItem, row: number): string {
  const { series, drop } = seriesAt(item.sets, row);
  return drop === 0 ? `Série ${series + 1}` : `Drop-set${drop > 1 ? ` ${drop}` : ''} da série ${series + 1}`;
}

/** O que foi feito da última vez nesta mesma linha: a mesma série, com a carga baixada o mesmo número de vezes. */
export function sameRow(last: DoneSet[], item: LiveItem, row: number): DoneSet | undefined {
  const { series, drop } = seriesAt(item.sets, row);
  return seriesOf(last)[series]?.[drop];
}

/** Quantas séries foram feitas. O drop-set faz parte da série dele. */
export const madeSeries = (item: LiveItem): number => seriesOf(item.sets).filter((serie) => serie.some((row) => row.done)).length;

/** Muda os números de uma linha, feita ou não. */
export function setRow(s: LiveSession, i: number, j: number, { kg, reps }: Partial<DoneSet>): LiveSession {
  const item = s.items[i];
  if (!item?.sets[j]) return s;
  const patch = {
    ...(kg !== undefined && { kg: Math.min(MAX_KG, Math.max(0, Math.round(kg * 100) / 100)) }),
    ...(reps !== undefined && { reps: Math.min(MAX_REPS, Math.max(1, Math.round(reps))) }),
  };
  const changed = { ...item.sets[j], ...patch, own: true };
  // Na primeira vez, as séries de baixo acompanham, até a primeira já feita ou já mudada pela pessoa.
  let follow = item.fresh && !changed.drop;
  let above = { row: changed, moved: patch.kg !== undefined };
  const sets = item.sets.map((row, k) => {
    if (k <= j) return k === j ? changed : row;
    const free = !row.done && !row.own;
    if (!row.drop && !free) follow = false;
    // No drop-set, a carga continua 20% abaixo da linha de cima.
    const moved = row.drop ? free && above.moved : follow;
    const now = !moved ? row : row.drop ? { ...row, kg: lowered(above.row, item.step).kg } : { ...row, ...patch };
    above = { row: { ...now, own: true }, moved: moved && patch.kg !== undefined };
    return now;
  });
  return patchItem(s, i, { sets });
}

/** Mais uma série, igual à de cima e sem drop-set. */
export function addRow(s: LiveSession, i: number): LiveSession {
  if (s.items[i]?.cardio) return s;
  const series = seriesOf(s.items[i]?.sets ?? []);
  return series.length === 0 || series.length >= MAX_SETS ? s : patchItem(s, i, { sets: [...s.items[i].sets, { ...series[series.length - 1][0], done: false }] });
}

/** Os exercícios que se fazem juntos com este, e ele mesmo. */
export const togetherWith = (s: LiveSession, i: number): number[] => blocksOf(s.items).find((b) => b.includes(i)) ?? [i];

/** Mais uma volta: no bi-set, uma série de cada. */
export const addRound = (s: LiveSession, i: number): LiveSession => togetherWith(s, i).filter((k) => !s.items[k]?.skipped).reduce(addRow, s);

/** A última série pode sair, se não foi feita e não é a única. */
export const canRemoveRow = (item: LiveItem): boolean => {
  const series = seriesOf(item.sets);
  return series.length > 1 && series[series.length - 1].every((row) => !row.done);
};

export const removeRow = (s: LiveSession, i: number): LiveSession =>
  s.items[i] && canRemoveRow(s.items[i]) ? { ...patchItem(s, i, { sets: seriesOf(s.items[i].sets).slice(0, -1).flat() }), go: null } : s;

/** O que saiu do treino, com o que é preciso para voltar. */
export type Cut = {
  session: string;
  item: LiveItem;
  /** O lugar do exercício e qual deles é, se o mesmo entrou duas vezes. */
  at: number;
  nth: number;
  /** As linhas que saem juntas e onde a primeira estava. */
  row: number;
  rows: SetRow[];
  /** Era a única série: o exercício sai com ela. */
  gone: boolean;
  planId: string | null;
  title: string;
};

const nthOf = (items: LiveItem[], i: number) => items.slice(0, i).filter((x) => x.name === items[i].name).length;

/** O que sai ao excluir uma linha: a série leva o drop-set dela junto; o drop-set sai sozinho. */
export function cutAt(s: LiveSession, { item: i, row }: Place): Cut | null {
  const item = s.items[i];
  if (!item?.sets[row]) return null;
  const end = item.sets[row].drop ? row + 1 : item.sets.findIndex((r, k) => k > row && !r.drop);
  const rows = item.sets.slice(row, end < 0 ? undefined : end);
  return { session: s.id, item, at: i, nth: nthOf(s.items, i), row, rows, gone: rows.length === item.sets.length, planId: s.planId, title: s.title };
}

/** Tira a série, feita ou não. */
export function removeCut(s: LiveSession, { at: i, row, rows, gone }: Cut, now: number): LiveSession {
  const item = s.items[i];
  if (!item || s.pausedAt !== null) return s;
  const bare = { ...patchItem(s, i, { sets: spliced(item.sets, row, rows.length), cuts: (item.cuts ?? 0) + 1 }), go: s.go?.item === i ? null : s.go };
  const next = { ...(gone ? removeItem(bare, i) : bare), activeAt: now, ...(rows.some((r) => r.done) && { minutes: null }) };
  return turn(next) === null ? { ...next, rest: null } : next;
}

/** Desfaz a exclusão, mesmo que a pessoa já tenha marcado outra coisa ou mudado a ordem. */
export function restoreCut(s: LiveSession, cut: Cut): LiveSession {
  if (s.id !== cut.session) return s;
  const { item, rows } = cut;
  const i = s.items.findIndex((x, k) => x.name === item.name && nthOf(s.items, k) === cut.nth);
  if (!cut.gone && i >= 0) {
    const { sets, cuts = 0 } = s.items[i];
    let row = Math.min(cut.row, sets.length);
    // Uma série não entra no meio do drop-set de outra.
    while (!rows[0].drop && sets[row]?.drop) row++;
    return patchItem(s, i, { sets: spliced(sets, row, 0, ...rows), cuts: cuts + 1 });
  }
  // Nem um exercício entre dois que se fazem juntos.
  let at = Math.min(cut.at, s.items.length);
  while (s.items[at]?.joined) at++;
  const empty = s.items.length === 0;
  const back = { ...item, joined: undefined, cuts: (item.cuts ?? 0) + 1 };
  return { ...s, items: spliced(s.items, at, 0, back), at: !empty && s.at >= at ? s.at + 1 : s.at, go: null, ...(empty && { planId: cut.planId, title: cut.title }) };
}

/** Onde dá para fazer drop-set. `now`: a série acabou de ser feita, então é só baixar a carga e seguir. */
export type DropSpot = { item: number; series: number; now: boolean };

/** A série que acabou de ser feita e a última de cada exercício do bloco. Sem carga não há o que baixar. */
export function dropSpots(s: LiveSession, i: number): DropSpot[] {
  const block = togetherWith(s, i).filter((k) => !s.items[k].skipped);
  const made = block.filter((k) => madeSets(s.items[k]).length > 0);
  const recent = made.includes(s.at) ? s.at : made[made.length - 1];
  const spots: DropSpot[] = [];
  if (recent !== undefined) spots.push({ item: recent, series: seriesOf(s.items[recent].sets).findLastIndex((serie) => serie[0].done), now: true });
  for (const item of block) {
    const series = seriesOf(s.items[item].sets);
    if (!series[series.length - 1][0].done) spots.push({ item, series: series.length - 1, now: false });
  }
  return spots.filter(({ item, series }) => {
    const serie = seriesOf(s.items[item].sets)[series];
    return serie && serie.length <= MAX_DROPS && serie[serie.length - 1].kg > 0;
  });
}

/** Mais uma linha, com menos carga, embaixo da série. Se a série já foi feita, é para fazer agora: o descanso para. */
export function addDrop(s: LiveSession, i: number, series: number, now: number): LiveSession {
  const item = s.items[i];
  const all = seriesOf(item?.sets ?? []);
  if (!all[series] || all[series].length > MAX_DROPS || s.pausedAt !== null) return s;
  const above = all[series][all[series].length - 1];
  const row = all.slice(0, series + 1).flat().length;
  const next = patchItem(s, i, { sets: spliced(item.sets, row, 0, { ...lowered(above, item.step), done: false }) });
  if (above.done) return { ...next, at: i, rest: null, go: { item: i, row }, activeAt: now };
  return { ...next, go: s.go?.item === i && s.go.row >= row ? { item: i, row: s.go.row + 1 } : s.go };
}

/** Da linha `from` em diante, as cargas mais baixas da mesma série que ainda não foram feitas. */
const withoutDrops = (sets: SetRow[], from: number): SetRow[] => {
  const end = sets.findIndex((row, k) => k >= from && !row.drop);
  return sets.filter((row, k) => k < from || (end >= 0 && k >= end) || row.done);
};

/** Muda a ordem ou as ligações dos exercícios. `current` é o da vez, pelo lugar que ele tinha. */
const arrange = (s: LiveSession, blocks: number[][], current: number): LiveSession => ({
  ...s, items: fromBlocks(s.items, blocks), at: Math.max(0, blocks.flat().indexOf(current)), go: null,
});

/** Exercício com série feita não sai: seria perder o que a pessoa já marcou. */
export function removeItem(s: LiveSession, i: number): LiveSession {
  if (!s.items[i] || madeSets(s.items[i]).length > 0) return s;
  const blocks = blocksOf(s.items).map((b) => b.filter((k) => k !== i)).filter((b) => b.length > 0);
  // Lista esvaziada é outro treino: não conta mais para a ficha.
  const plan = blocks.length === 0 ? { planId: null, title: '' } : {};
  return { ...arrange(s, blocks, i !== s.at ? s.at : i < s.items.length - 1 ? i + 1 : i - 1), ...plan };
}

/** Só o que ainda falta passa para outro exercício. */
const untouched = (item: LiveItem) => (item.cardio && (item.cardio.ms > 0 || item.cardio.since !== null) ? [] : seriesOf(item.sets)).filter((serie) => serie.every((row) => !row.done));
export const canReplace = (item: LiveItem): boolean => untouched(item).length > 0;

/**
 * Outro exercício no lugar deste, com as séries que faltavam e a carga da última vez dele. As já feitas continuam no antigo, que fica
 * sozinho em cima: elas foram feitas nele.
 */
export function replaceItem(s: LiveSession, i: number, name: string, history: Activity[], now: number): LiveSession {
  const old = s.items[i];
  if (!old || !name.trim() || sameName(old.name) === sameName(name) || s.pausedAt !== null || !canReplace(old)) return s;
  // Um aparelho só dá lugar a outro aparelho: minutos não viram séries.
  if (isCardio(name) !== (old.cardio !== undefined)) return s;
  const left = untouched(old);
  const from = old.from ?? old.name;
  const fresh: LiveItem = {
    ...newItem(name, history, {
      sets: left.length, reps: left[0][0].reps, drops: left.map((serie) => serie.length - 1), ...(old.cardio && { minutes: old.cardio.goalS / 60, meters: old.cardio.goalM ?? 0 }),
    }),
    ...(old.joined && { joined: true }),
    ...(sameName(from) !== sameName(name) && { from }),
  };
  const made = madeSets(old);
  const items = s.items.map((item, k) => (k === i ? fresh : item));
  if (made.length === 0) return { ...s, items, go: s.go?.item === i ? null : s.go, activeAt: now };
  const above = togetherWith(s, i)[0];
  const moved = (k: number) => (k >= above ? k + 1 : k);
  return {
    ...s, items: spliced(items, above, 0, { ...old, joined: undefined, sets: made, cuts: (old.cuts ?? 0) + 1 }), at: moved(s.at),
    go: s.go && s.go.item !== i ? { ...s.go, item: moved(s.go.item) } : null, activeAt: now,
  };
}

const isOpen = (item: LiveItem) => !item.skipped && item.sets.some((row) => !row.done);

/**
 * As linhas de um bloco na ordem em que se fazem: 1A, 1B, 2A, 2B, cada uma com o drop-set logo depois. `round` é a volta.
 * Exercício pulado fica de fora.
 */
export function rowsInOrder(s: LiveSession, i: number): (Place & { round: number })[] {
  const lists = togetherWith(s, i).map((item) => {
    const { sets, skipped } = s.items[item];
    return skipped ? [] : sets.map((_, row) => ({ item, row, round: seriesAt(sets, row).series }));
  });
  const rounds = Math.max(0, ...lists.flat().map((p) => p.round + 1));
  return Array.from({ length: rounds }, (_, round) => lists.flatMap((list) => list.filter((p) => p.round === round))).flat();
}

const undone = (s: LiveSession) => ({ item, row }: Place) => !s.items[item].sets[row].done;

/** A linha da vez: a que não espera descanso ou a primeira por fazer do exercício atual; feito ele, a do próximo. `null` quando acabou. */
export function turn(s: LiveSession): Place | null {
  if (s.go && s.items[s.go.item]?.sets[s.go.row]?.done === false) return s.go;
  for (let k = 0; k < s.items.length; k++) {
    const next = rowsInOrder(s, (s.at + k) % s.items.length).find(undone(s));
    if (next) return { item: next.item, row: next.row };
  }
  return null;
}

/** O exercício da vez. `null` quando acabou. */
export const nextIndex = (s: LiveSession): number | null => turn(s)?.item ?? null;

/** Feita a linha, a próxima da mesma volta. `null`: a volta acabou, e agora sim descansa. */
function followUp(s: LiveSession, { item, row }: Place): Place | null {
  const order = rowsInOrder(s, item);
  const here = order.findIndex((p) => p.item === item && p.row === row);
  const left = order.filter((p, k) => p.round === order[here]?.round && undone(s)(p) && (k > here || p.item !== item));
  const next = left.find((p) => order.indexOf(p) > here) ?? left[0];
  return next ? { item: next.item, row: next.row } : null;
}

/** Depois da última série do treino não há descanso. */
const restNow = (s: LiveSession, now: number): LiveSession => ({
  ...s, go: null, rest: turn({ ...s, go: null }) === null ? null : { endsAt: now + s.restS * 1000, total: s.restS },
});

/** O que já foi feito: séries e cardios, cada um valendo um. */
export const doneSets = (s: LiveSession) => s.items.reduce((sum, item) => sum + madeSeries(item), 0);

/** Tudo o que o treino tem. De um exercício pulado, só conta o que foi feito. */
export const allSets = (s: LiveSession) => s.items.reduce((sum, item) => sum + (item.skipped ? madeSeries(item) : seriesOf(item.sets).length), 0);

/** Só a musculação, sem os cardios. */
const lifting = (s: LiveSession): LiveSession => ({ ...s, items: s.items.filter((i) => !i.cardio) });
/** O que concluir agora guardaria: "3 séries e 12 min de cardio". Vazio sem nada feito. */
export function doneText(s: LiveSession, now: number): string {
  const series = doneSets(lifting(s));
  const ms = closeCardio(s, now).items.reduce((sum, { cardio, sets }) => sum + (cardio && sets[0].done ? cardio.ms : 0), 0);
  return [series > 0 && count(series, 'série', 'séries'), ms > 0 && `${minutesText(ms / 1000)} de cardio`].filter(Boolean).join(' e ');
}
/** "2 séries e 1 cardio" */
export function leftText(s: LiveSession): string {
  const bare = lifting(s);
  const series = allSets(bare) - doneSets(bare);
  const cardio = allSets(s) - doneSets(s) - series;
  return [series > 0 && count(series, 'série', 'séries'), cardio > 0 && count(cardio, 'cardio', 'cardios')].filter(Boolean).join(' e ');
}
/** Os números do alto da tela. `all` é zero em um treino só de cardio. */
export const liveSeries = (s: LiveSession) => ({ done: doneSets(lifting(s)), all: allSets(lifting(s)) });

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

/** Quanto tempo de um cardio já correu. */
export const timerMs = ({ ms, since }: Timer, now: number): number => ms + (since === null ? 0 : Math.max(0, now - since));

/** O cardio que está correndo. */
export function runningCardio(s: LiveSession): number | null {
  const i = s.items.findIndex((item) => item.cardio?.since != null);
  return i < 0 ? null : i;
}

/** Tempo de cardio do treino, com o que está correndo. */
export const liveCardioMs = (s: LiveSession, now: number): number =>
  s.items.reduce((sum, { cardio }) => sum + (cardio ? timerMs(cardio, now) : 0), 0);

const patchTimer = (s: LiveSession, i: number, patch: Partial<Timer>): LiveSession =>
  s.items[i]?.cardio ? patchItem(s, i, { cardio: { ...s.items[i].cardio, ...patch } }) : s;

const stopped = (timer: Timer, now: number): Timer => ({ ...timer, ms: timerMs(timer, now), since: null, held: false });

/** Só um cardio corre por vez. */
const stopAll = (s: LiveSession, now: number): LiveSession =>
  runningCardio(s) === null ? s : { ...s, items: s.items.map((item) => (item.cardio?.since != null ? { ...item, cardio: stopped(item.cardio, now) } : item)) };

/** Começa ou continua. O descanso acaba: a pessoa já está no aparelho. */
export function startCardio(s: LiveSession, i: number, now: number): LiveSession {
  const item = s.items[i];
  if (!item?.cardio || item.sets[0].done || item.cardio.since !== null || s.pausedAt !== null) return s;
  return { ...patchItem(patchTimer(stopAll(s, now), i, { since: now, held: false }), i, { skipped: false }), at: i, rest: null, go: null, activeAt: now };
}

export const pauseCardio = (s: LiveSession, i: number, now: number): LiveSession =>
  s.items[i]?.cardio?.since == null ? s : { ...patchTimer(s, i, stopped(s.items[i].cardio!, now)), activeAt: now };

/** Um minuto a mais ou a menos. Antes de terminar, muda quanto fazer; depois, corrige quanto foi feito. */
export function nudgeCardio(s: LiveSession, i: number, minutes: number, now: number): LiveSession {
  const item = s.items[i];
  if (!item?.cardio) return s;
  const patch = item.sets[0].done ? { ms: clampMinutes(item.cardio.ms / 60_000 + minutes) * 60_000 } : { goalS: clampMinutes(item.cardio.goalS / 60 + minutes) * 60 };
  return { ...patchTimer(s, i, patch), activeAt: now };
}

/** Escolheu o tempo na roda. */
export const setCardioGoal = (s: LiveSession, i: number, minutes: number, now: number): LiveSession => ({ ...patchTimer(s, i, { goalS: clampMinutes(minutes) * 60 }), activeAt: now });

/** A distância que o aparelho mostrou. Zero é "não informei". */
export const setCardioMeters = (s: LiveSession, i: number, meters: number): LiveSession => patchTimer(s, i, { meters: meters > 0 ? Math.min(CARDIO_METERS.max, Math.round(meters)) : null });

/** Terminou o cardio, antes ou depois da hora. Quem não ligou o relógio fez o tempo combinado. Não há descanso: o próximo exercício é em outro lugar. */
function finishCardio(s: LiveSession, i: number, now: number): LiveSession {
  const timer = stopped(s.items[i].cardio!, now);
  const ms = timer.ms > 0 ? timer.ms : timer.goalS * 1000;
  return { ...patchRow(patchItem(s, i, { cardio: { ...timer, ms }, skipped: false }), i, 0, { done: true }), ...marked(s, now), at: i, rest: null, go: null };
}

/** Menos que isso, um cardio largado no meio não entra no treino. */
const MIN_CARDIO_MS = 60_000;

/** Concluir com o cardio correndo, ou parado no meio, guarda o que já foi feito dele. */
export function closeCardio(s: LiveSession, now: number): LiveSession {
  return s.items.reduce((next, { cardio, sets }, i) => {
    if (!cardio || sets[0].done || timerMs(cardio, now) < MIN_CARDIO_MS) return next;
    // Parado antes das últimas séries, o fim do treino continua sendo a última série.
    if (cardio.since !== null || next.lastAt === null) return { ...finishCardio(next, i, now), at: next.at };
    return patchRow(patchItem(next, i, { cardio: stopped(cardio, now) }), i, 0, { done: true });
  }, s);
}

/** Marca a linha como feita, em qualquer ordem; tocar de novo desmarca. O descanso começa, a não ser que falte algo da mesma volta. */
export function toggleRow(s: LiveSession, i: number, j: number, now: number): LiveSession {
  const row = s.items[i]?.sets[j];
  if (!row || s.pausedAt !== null) return s;
  if (s.items[i].cardio && !row.done) return finishCardio(s, i, now);
  if (row.done) return { ...patchRow(s, i, j, { done: false, own: true }), rest: null, go: null, activeAt: now, minutes: null };
  const next = { ...patchRow(patchItem(s, i, { skipped: false }), i, j, { done: true }), ...marked(s, now), at: i, go: null };
  const go = followUp(next, { item: i, row: j });
  return go ? { ...next, go, rest: null } : restNow(next, now);
}

/** Pular o que viria sem descanso. O drop-set não feito sai; o outro exercício do bi-set continua por fazer. */
export function skipGo(s: LiveSession, now: number): LiveSession {
  if (!s.go) return s;
  const { item, row } = s.go;
  const drop = s.items[item].sets[row].drop;
  const next = { ...(drop ? patchItem(s, item, { sets: withoutDrops(s.items[item].sets, row) }) : s), go: null, activeAt: now };
  const order = rowsInOrder(next, item);
  const here = order.findIndex((p) => p.item === item && p.row === (drop ? row - 1 : row));
  const go = order.find((p, k) => k > here && p.round === order[here]?.round && undone(next)(p));
  return go ? { ...next, go: { item: go.item, row: go.row }, rest: null } : restNow(next, now);
}

/** Séries feitas sem marcar na hora: marca todas as que faltam no exercício, com os números que estão nas linhas. */
export function markAll(s: LiveSession, i: number, now: number): LiveSession {
  if (!s.items[i] || s.pausedAt !== null || !s.items[i].sets.some((row) => !row.done)) return s;
  if (s.items[i].cardio) return finishCardio(s, i, now);
  return { ...patchItem(s, i, { sets: s.items[i].sets.map((row) => ({ ...row, done: true })), skipped: false }), ...marked(s, now), at: i, rest: null, go: null };
}

/** Os descansos da roda, em segundos: de 5 em 5 até dois minutos e de 15 em 15 daí em diante. O atual entra mesmo que não esteja entre eles. */
export function restChoices(current: number): number[] {
  const all = new Set([current]);
  for (let s = REST.min; s <= REST.max; s += s < 120 ? 5 : 15) all.add(s);
  return [...all].sort((a, b) => a - b);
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

/** O cardio que corria para com o treino e volta com ele. */
const holdCardio = (s: LiveSession, now: number): LiveSession => {
  const i = runningCardio(s);
  return i === null ? s : patchTimer(s, i, { ...stopped(s.items[i].cardio!, now), held: true });
};
const releaseCardio = (s: LiveSession, now: number): LiveSession => {
  const i = s.items.findIndex((item) => item.cardio?.held);
  return i < 0 ? s : patchTimer(s, i, { since: now, held: false });
};

/** Para o relógio do treino, e o do descanso e o do cardio junto. */
export const pause = (s: LiveSession, now: number): LiveSession =>
  s.startedAt === null || s.pausedAt !== null ? s : { ...holdCardio(pauseRest(s, now), now), pausedAt: now };

export const resume = (s: LiveSession, now: number): LiveSession =>
  s.pausedAt === null ? s : { ...releaseCardio(resumeRest(s, now), now), pausedAt: null, pausedMs: s.pausedMs + Math.max(0, now - s.pausedAt), activeAt: now };

/** Tempo de treino, sem o que ficou parado. */
export const elapsedMs = (s: LiveSession, now: number): number =>
  s.startedAt === null ? 0 : Math.max(0, (s.pausedAt ?? now) - s.startedAt - s.pausedMs);

/** Há quanto tempo a pessoa não marca nada, em milissegundos. Pausado ou ainda não começado, zero. Fazendo cardio, só conta depois do tempo combinado. */
export function idleMs(s: LiveSession, now: number): number {
  if (s.startedAt === null || s.pausedAt !== null || s.phase === 'end') return 0;
  const i = runningCardio(s);
  const timer = i === null ? null : s.items[i].cardio!;
  const busy = timer ? timer.since! + Math.max(0, timer.goalS * 1000 - timer.ms) : 0;
  return Math.max(0, now - Math.max(busy, s.activeAt ?? s.lastAt ?? s.startedAt));
}

/** Resposta a "descontar esse tempo?". O que sai do treino sai também do cardio que ficou correndo. */
export function settleIdle(s: LiveSession, discount: boolean, now: number): LiveSession {
  const idle = discount ? idleMs(s, now) : 0;
  const i = runningCardio(s);
  const next = i === null ? s : patchTimer(s, i, { since: s.items[i].cardio!.since! + idle });
  return { ...next, pausedMs: s.pausedMs + idle, activeAt: now };
}

/** Pular por hoje. O que já foi feito no exercício continua valendo. */
export function skipItem(s: LiveSession, i: number, now: number): LiveSession {
  if (!s.items[i] || !isOpen(s.items[i])) return s;
  const next = { ...patchItem(pauseCardio(s, i, now), i, { skipped: true }), go: null, activeAt: now };
  return nextIndex(next) === null ? { ...next, rest: null } : next;
}

/** Tem outro exercício por fazer além deste e dos que se fazem junto com ele. */
export function canDefer(s: LiveSession, i: number): boolean {
  const block = togetherWith(s, i);
  return block.some((k) => isOpen(s.items[k])) && s.items.some((item, k) => !block.includes(k) && isOpen(item));
}

/** Aparelho ocupado: o exercício vai para o fim da fila, com os que se fazem junto. */
export function deferItem(s: LiveSession, i: number, now: number): LiveSession {
  if (!s.items[i] || !canDefer(s, i)) return s;
  const blocks = blocksOf(s.items);
  const from = blockAt(s.items, i);
  const current = blocks[from].includes(s.at) ? (blocks[from + 1] ?? blocks[0])[0] : s.at;
  return { ...arrange(s, [...blocks.filter((_, k) => k !== from), blocks[from]], current), activeAt: now };
}

/**
 * Muda um exercício de lugar, ou o bi-set inteiro: `from` e `to` contam blocos. O que a pessoa está fazendo continua sendo o da vez,
 * com duas exceções: se ele mesmo desceu, a vez é de quem ficou no lugar; e se outro foi posto na frente dele, é esse que ela quer fazer agora.
 */
export function moveBlock(s: LiveSession, from: number, to: number, now: number): LiveSession {
  const blocks = blocksOf(s.items);
  if (from === to || !blocks[from] || !blocks[to]) return s;
  const next = spliced(spliced(blocks, from, 1), to, 0, blocks[from]);
  const item = nextIndex(s) ?? s.at;
  const current = blockAt(s.items, item);
  const ahead = from > current && to <= current && blocks[from].some((k) => isOpen(s.items[k]));
  return { ...arrange(s, next, from === current || ahead ? next[Math.min(from, to)][0] : item), activeAt: now };
}

/** Faz sentido juntar: cabem em um bi-set ou tri-set, e os dois ainda têm o que fazer. */
export function canPair(s: LiveSession, a: number, b: number): boolean {
  const blocks = blocksOf(s.items);
  const open = (k: number) => blocks[k]?.some((i) => isOpen(s.items[i]));
  // Cardio se faz sozinho.
  if ([a, b].some((k) => blocks[k]?.some((i) => s.items[i].cardio))) return false;
  return canJoin(blocks[a], blocks[b]) && Boolean(open(a) && open(b));
}

/** Bi-set: o bloco `from` passa a ser feito junto com o `onto`, logo depois dele. Se um dos dois é o da vez, os dois passam a ser. */
export function joinBlocks(s: LiveSession, from: number, onto: number, now: number): LiveSession {
  const blocks = blocksOf(s.items);
  if (!canJoin(blocks[from], blocks[onto]) || [...blocks[from], ...blocks[onto]].some((i) => s.items[i].cardio)) return s;
  const next = blocks.map((b, k) => (k === onto ? [...b, ...blocks[from]] : b)).filter((_, k) => k !== from);
  return { ...arrange(s, next, nextIndex(s) ?? s.at), activeAt: now };
}

/** Desfaz o bi-set. De três, só este sai, e os outros dois continuam juntos. */
export function splitItem(s: LiveSession, i: number, now: number): LiveSession {
  const blocks = blocksOf(s.items);
  const mine = blockAt(s.items, i);
  if (!blocks[mine] || blocks[mine].length < 2) return s;
  const rest = blocks[mine].filter((k) => k !== i);
  const next = spliced(blocks, mine, 1, ...(blocks[mine][0] === i ? [[i], rest] : [rest, [i]]));
  return { ...arrange(s, next, nextIndex(s) ?? s.at), activeAt: now };
}

export function finish(s: LiveSession, now: number): LiveSession {
  const closed = closeCardio(s, now);
  return doneSets(closed) > 0 ? { ...stopAll(closed, now), phase: 'end', rest: null, go: null } : s;
}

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

/** O mesmo para a musculação: o cardio não entra na conta dos músculos e só dá nome ao treino que é todo dele. */
export function gymTitle(list: { name: string; cardio?: unknown }[]): string {
  const lifts = list.filter((e) => !e.cardio);
  return lifts.length === 0 && list.length > 0 ? 'Cardio' : muscleTitle(lifts.map((e) => e.name));
}

export const defaultTitle = (s: LiveSession): string => gymTitle(s.items.filter((i) => madeSets(i).length > 0)) || 'Treino de musculação';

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
      exercises: s.items.map((i, k) => ({
        name: i.name,
        sets: i.cardio ? [] : seriesOf(i.sets).flatMap((serie) => serie.filter((d) => d.done).map((d, n) => ({ reps: String(d.reps), kg: String(d.kg), ...(n > 0 && { drop: true }) }))),
        // Só foi junto se alguma série do outro também foi feita.
        joined: togetherWith(s, k).some((other) => other < k && madeSets(s.items[other]).length > 0),
      })),
    },
    history,
    end,
  );
  // A pessoa treinou com o relógio ligado: vale o horário exato, não o arredondado do registro à mão.
  const cardio = cardioOf(s);
  return { ...activity, startAt, durationS, planId: s.planId, ...(cardio.length > 0 && { cardio }) };
}

/** Os cardios feitos, cada um com quantas linhas de série vieram antes. */
function cardioOf(s: LiveSession): Cardio[] {
  let at = 0;
  const found: Cardio[] = [];
  for (const item of s.items) {
    if (!item.cardio) at += madeSets(item).length;
    else if (item.sets[0].done) found.push({ exercise: item.name, durationS: Math.max(1, Math.round(item.cardio.ms / 1000)), distanceM: item.cardio.meters, at });
  }
  return found;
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
