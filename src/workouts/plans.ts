import type { Activity, WodFormat } from '@/profile/types';
import type { WorkoutModality } from '@/theme';
// Caminhos com extensão: os testes rodam no Node.
import { formatNumber, inOrder } from '../lib/format.ts';
import { CARDIO_METERS, CARDIO_MINUTES, clampMinutes, kmLabel, partsOf } from './cardio.ts';
import { isCardio, sameName } from './catalog.ts';
import { blockAt, blocksOf, canJoin, fromBlocks, MAX_DROPS, MAX_TOGETHER, seriesOf, spliced } from './combos.ts';
import { count } from './describe.ts';
import { newForm, type ManualModality, type WorkoutForm } from './form.ts';
import { gymTitle, madeSeries, madeSets, MAX_REPS, MAX_SETS, muscleTitle, newItem, newSession, type LiveItem, type LiveSession } from './live.ts';

/** Fichas de treino, até sete de cada tipo (docs/especificacao.md, seção 3). Lógica pura, sem tela nem banco. */

/**
 * Um item da ficha. O que os números dizem muda com o tipo de treino:
 * - Musculação: séries e repetições de cada uma. Com `minutes`, é cardio: vale o tempo, e `meters` é a distância, se a pessoa quis uma.
 * - Crossfit: `reps` é o total do WOD (no AMRAP e no EMOM, o de cada round), e 0 é "sem número".
 * - Casa: `reps` é o de cada round.
 * - Corrida: `sets` vezes `meters`, em metros.
 */
export type PlanExercise = {
  name: string;
  sets: number;
  reps: number;
  meters?: number;
  /** Cardio, só na musculação: quanto tempo fazer. */
  minutes?: number;
  /** Bi-set, só na musculação: feito junto com o exercício de cima. */
  joined?: boolean;
  /** Drop-set, só na musculação: quantas vezes a carga baixa em cada série. Pode ser mais curta que o número de séries. */
  drops?: number[];
};

/** Documento de `users/{uid}/plans`. A carga não fica na ficha: ela vem da última vez que a pessoa fez o exercício. */
export type Plan = {
  id: string;
  modality: WorkoutModality;
  /** Lugar na ordem do rodízio, de A a G. Não aparece: o nome é a pessoa que dá. */
  letter: string;
  name: string;
  exercises: PlanExercise[];
  /** Só no crossfit. */
  format: WodFormat | null;
  /** Só no treino em casa. */
  rounds: number | null;
  /** Quando a pessoa arrumou a pilha, em milissegundos. A partir daí, a vez começa da primeira. */
  orderedAt?: number;
};

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
export const MAX_PLAN_NAME = 40;
export const MAX_PLAN_EXERCISES = 20;
export const MAX_ROUNDS = 20;

/** Partes de uma corrida, com a distância e as vezes em que cada uma começa. */
export const RUN_STEPS: PlanExercise[] = [
  { name: 'Aquecimento', sets: 1, reps: 1, meters: 1000 },
  { name: 'Ritmo leve', sets: 1, reps: 1, meters: 5000 },
  { name: 'Ritmo forte', sets: 1, reps: 1, meters: 3000 },
  { name: 'Tiro', sets: 6, reps: 1, meters: 400 },
  { name: 'Caminhada', sets: 1, reps: 1, meters: 500 },
  { name: 'Desaquecimento', sets: 1, reps: 1, meters: 1000 },
];

export const byLetter = (plans: Plan[]) => [...plans].sort((a, b) => inOrder(a.letter, b.letter) || inOrder(a.id.toLowerCase(), b.id.toLowerCase()));

export const ofSport = (plans: Plan[], modality: WorkoutModality) => plans.filter((p) => p.modality === modality);

/** Primeiro lugar livre entre as fichas do mesmo tipo: apagar a primeira não muda a ordem das outras. */
export const freeLetter = (plans: Plan[]): string | null => LETTERS.find((l) => plans.every((p) => p.letter !== l)) ?? null;

/** A lista de treinos vem do mais novo para o mais antigo. */
export const lastDone = (plan: Plan, history: Activity[]): Activity | undefined => history.find((a) => a.planId === plan.id);

/**
 * As fichas a partir da próxima da vez: a que vem depois da última feita. Sem nenhuma feita, começa na primeira.
 * Quem arruma a pilha escolhe também a próxima: só contam os treinos feitos depois disso.
 */
export function rotation(plans: Plan[], history: Activity[]): Plan[] {
  const sorted = byLetter(plans);
  const since = Math.max(0, ...plans.map((p) => p.orderedAt ?? 0));
  const last = history.find((a) => a.startAt.getTime() > since && sorted.some((p) => p.id === a.planId));
  const next = last ? (sorted.findIndex((p) => p.id === last.planId) + 1) % sorted.length : 0;
  return [...sorted.slice(next), ...sorted.slice(0, next)];
}

/** As fichas na ordem que a pessoa deu, com a primeira sendo a próxima da vez. */
export const reordered = (plans: Plan[], now: number): Plan[] => plans.slice(0, LETTERS.length).map((p, i) => ({ ...p, letter: LETTERS[i], orderedAt: now }));

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "hoje", "ontem", "há 3 dias" */
export function daysAgo(date: Date, now: Date): string {
  const days = Math.max(0, Math.round((midnight(now) - midnight(date)) / 86_400_000));
  return days === 0 ? 'hoje' : days === 1 ? 'ontem' : `há ${days} dias`;
}

/** "400 m", "12 km", "1,5 km" */
export const distance = (meters: number) =>
  meters < 1000 ? `${meters} m` : `${formatNumber(meters / 1000, 1)} km`;

export const totalMeters = (exercises: PlanExercise[]) => exercises.reduce((n, e) => n + e.sets * (e.meters ?? 0), 0);

const totalMinutes = (exercises: PlanExercise[]) => exercises.reduce((n, e) => n + (e.minutes ?? 0), 0);

/** O tamanho da ficha, no jeito de contar de cada treino. */
export function planSize({ modality, exercises, format, rounds }: Plan): string {
  switch (modality) {
    case 'gym': {
      const lifts = exercises.filter((e) => e.minutes === undefined).length;
      const minutes = totalMinutes(exercises);
      return [(lifts > 0 || minutes === 0) && count(lifts, 'exercício', 'exercícios'), minutes > 0 && `${minutes} min de cardio`].filter(Boolean).join(' · ');
    }
    case 'run':
      return `${distance(totalMeters(exercises))} · ${exercises.length === 1 ? exercises[0].name.toLowerCase() : `${exercises.length} partes`}`;
    case 'crossfit':
      return [count(exercises.length, 'movimento', 'movimentos'), format !== 'Outro' && format].filter(Boolean).join(' · ');
    case 'home':
      return [rounds && count(rounds, 'round', 'rounds'), count(exercises.length, 'exercício', 'exercícios')].filter(Boolean).join(' · ');
  }
}

/** Linha de baixo da pasta: o tamanho e quando foi a última vez. Corrida vem do celular, sem dizer de qual ficha. */
export function planMeta(plan: Plan, history: Activity[], now: Date): string {
  const done = lastDone(plan, history);
  return plan.modality === 'run' ? planSize(plan) : `${planSize(plan)} · ${done ? daysAgo(done.startAt, now) : 'nova'}`;
}

/** O que está escrito no papel de um exercício: "4 × 10", "45 reps", "6 × 400 m". */
export function exerciseText(modality: WorkoutModality, { sets, reps, meters, minutes }: PlanExercise): string {
  if (minutes !== undefined) return [`${minutes} min`, meters && kmLabel(meters)].filter(Boolean).join(' · ');
  if (modality === 'gym') return `${sets} × ${reps}`;
  if (modality === 'run') return `${sets > 1 ? `${sets} × ` : ''}${distance(meters ?? 0)}`;
  return reps > 0 ? count(reps, 'repetição', 'repetições') : '';
}

const clamp = (n: number, max: number, min = 1) => Math.min(max, Math.max(min, Math.round(n)));

export function newPlanExercise(name: string, modality: WorkoutModality = 'gym'): PlanExercise {
  if (modality === 'run') return { ...(RUN_STEPS.find((s) => s.name === name) ?? RUN_STEPS[1]), name };
  if (modality === 'gym') return isCardio(name) ? { name: name.trim(), sets: 1, reps: 1, minutes: CARDIO_MINUTES.start } : { name: name.trim(), sets: 3, reps: 10 };
  return { name: name.trim(), sets: 1, reps: modality === 'home' ? 10 : 0 };
}

/** Exercícios de um treino já feito, na ordem, com o número de séries, as repetições da primeira, o bi-set, o drop-set e os cardios. */
export function exercisesFrom(activity: Activity): PlanExercise[] {
  const found = new Map<string, PlanExercise>();
  const list: PlanExercise[] = [];
  for (const { name, sets, cardio } of partsOf(activity)) {
    if (cardio) list.push({ name, sets: 1, reps: 1, minutes: clampMinutes(cardio.durationS / 60), ...(cardio.distanceM && { meters: cardio.distanceM }) });
    for (const s of sets) {
      const key = sameName(name);
      const e = found.get(key);
      if (!e) {
        const first: PlanExercise = { name, sets: 1, reps: clamp(s.reps, MAX_REPS), ...(s.joined && { joined: true }) };
        found.set(key, first);
        list.push(first);
      } else if (s.drop) e.drops = dropped(e, e.sets - 1, (e.drops?.[e.sets - 1] ?? 0) + 1);
      else e.sets = clamp(e.sets + 1, MAX_SETS);
    }
  }
  return list.slice(0, MAX_PLAN_EXERCISES);
}

/** Para virar ficha: a distância que alguém fez no aparelho não é uma meta. */
export const asPlan = (list: PlanExercise[]): PlanExercise[] => list.map((e) => (e.minutes === undefined || !e.meters ? e : { ...e, meters: 0 }));

/** Muda o tempo de um cardio. */
export const setPlanMinutes = (list: PlanExercise[], i: number, minutes: number): PlanExercise[] => list.map((e, j) => (j === i ? { ...e, minutes: clampMinutes(minutes) } : e));

/** Distância de um cardio, de meio em meio quilômetro. Abaixo do primeiro passo ela fica livre. */
export const stepPlanMeters = (list: PlanExercise[], i: number, up: boolean): PlanExercise[] =>
  list.map((e, j) => (j === i ? { ...e, meters: Math.min(CARDIO_METERS.max, Math.max(0, (e.meters ?? 0) + (up ? 1 : -1) * CARDIO_METERS.step)) } : e));

/** A lista de drop-sets com a série `i` mudada. */
const dropped = ({ sets, drops = [] }: PlanExercise, i: number, n: number): number[] =>
  Array.from({ length: sets }, (_, k) => (k === i ? Math.min(MAX_DROPS, n) : (drops[k] ?? 0)));

/** Mudar o número de séries. O drop-set que só existe na última continua na última. */
export function changeExercise(list: PlanExercise[], i: number, patch: Partial<Pick<PlanExercise, 'sets' | 'reps'>>): PlanExercise[] {
  return list.map((e, j) => {
    if (j !== i) return e;
    const next = { ...e, sets: clamp(patch.sets ?? e.sets, MAX_SETS), reps: clamp(patch.reps ?? e.reps, MAX_REPS) };
    if (!e.drops || next.sets === e.sets) return next;
    const last = e.drops[e.sets - 1] ?? 0;
    const others = e.drops.slice(0, e.sets - 1);
    return { ...next, drops: others.every((n) => n === 0) ? dropped({ ...next, drops: [] }, next.sets - 1, last) : dropped(next, -1, 0) };
  });
}

const hasDrops = (e: PlanExercise) => Boolean(e.drops?.some((n) => n > 0));

/** "Drop-set na última série", "Drop-set na 1ª e 3ª séries". `null` sem nenhum. */
export function dropText(e: PlanExercise): string | null {
  if (!hasDrops(e)) return null;
  const at = Array.from({ length: e.sets }, (_, k) => k).filter((k) => (e.drops?.[k] ?? 0) > 0);
  if (at.length === e.sets) return e.sets === 1 ? 'Drop-set' : 'Drop-set em todas as séries';
  if (at.length === 1 && at[0] === e.sets - 1) return 'Drop-set na última série';
  const names = at.map((k) => `${k + 1}ª`);
  return names.length === 1 ? `Drop-set na ${names[0]} série` : `Drop-set na ${names.slice(0, -1).join(', ')} e ${names[names.length - 1]} séries`;
}

/** Em quais séries a carga baixa. `custom` é o que veio de um treino feito, série por série. */
export type DropWhere = 'none' | 'last' | 'all' | 'custom';
export function dropWhere(e: PlanExercise): DropWhere {
  if (!hasDrops(e)) return 'none';
  const on = Array.from({ length: e.sets }, (_, k) => (e.drops?.[k] ?? 0) > 0);
  if (e.sets > 1 && on.every(Boolean)) return 'all';
  return on.findIndex(Boolean) === e.sets - 1 ? 'last' : 'custom';
}
export const setDrops = (list: PlanExercise[], i: number, where: Exclude<DropWhere, 'custom'>): PlanExercise[] =>
  list.map((e, j) => (j === i ? { ...e, drops: where === 'none' ? [] : Array.from({ length: e.sets }, (_, k) => (where === 'all' || k === e.sets - 1 ? 1 : 0)) } : e));

/** O mesmo exercício com outro equipamento, no mesmo lugar e com as mesmas séries. Se ele já está na ficha, nada muda. */
export const swapExercise = (list: PlanExercise[], i: number, name: string): PlanExercise[] =>
  list.some((e, j) => j !== i && sameName(e.name) === sameName(name)) ? list : list.map((e, j) => (j === i ? { ...e, name } : e));

/** Faz estes exercícios, e só eles, juntos, no lugar do primeiro. Com um só, ele volta a ficar sozinho. */
export function together(list: PlanExercise[], members: number[]): PlanExercise[] {
  const mine = [...members].sort((a, b) => a - b).slice(0, MAX_TOGETHER);
  if (mine.length === 0) return list;
  const at = blockAt(list, mine[0]);
  const blocks = blocksOf(list).flatMap((b, k) => {
    const rest = b.filter((i) => !mine.includes(i));
    if (k !== at) return [rest];
    // Quem estava junto e vinha antes continua antes.
    return [rest.filter((i) => i < mine[0]), mine, rest.filter((i) => i > mine[0])];
  });
  return fromBlocks(list, blocks.filter((b) => b.length > 0));
}

/** Leva um exercício, ou um bi-set inteiro, para outro lugar da fila. */
export function moveBlockTo(list: PlanExercise[], from: number, to: number): PlanExercise[] {
  const blocks = blocksOf(list);
  if (from === to || !blocks[from] || !blocks[to]) return list;
  return fromBlocks(list, spliced(spliced(blocks, from, 1), to, 0, blocks[from]));
}

/** Cabem juntos, e nenhum deles é cardio, que se faz sozinho. */
export function canJoinIn(list: PlanExercise[], a: number, b: number): boolean {
  const blocks = blocksOf(list);
  return canJoin(blocks[a], blocks[b]) && [...blocks[a], ...blocks[b]].every((i) => list[i].minutes === undefined);
}

/** Dois blocos viram um, com o que chegou logo depois. */
export function joinBlocksIn(list: PlanExercise[], from: number, onto: number): PlanExercise[] {
  const blocks = blocksOf(list);
  if (!canJoinIn(list, from, onto)) return list;
  return fromBlocks(list, blocks.map((b, k) => (k === onto ? [...b, ...blocks[from]] : b)).filter((_, k) => k !== from));
}

/** Quem fazia bi-set com ele fica sozinho, e não junto com o de cima. */
export const removeExercise = (list: PlanExercise[], i: number): PlanExercise[] =>
  fromBlocks(list, blocksOf(list).map((b) => b.filter((k) => k !== i)).filter((b) => b.length > 0));

/** Repetições de um movimento do WOD. Vazio, ou zero, é "sem número". */
export const setTotal = (list: PlanExercise[], i: number, reps: number): PlanExercise[] =>
  list.map((e, j) => (j === i ? { ...e, reps: clamp(reps, 9999, 0) } : e));

/** Aumenta ou diminui a distância de uma parte da corrida: de 100 em 100 m até 1 km, depois de meio em meio. */
export const stepMeters = (list: PlanExercise[], i: number, up: boolean): PlanExercise[] =>
  list.map((e, j) => {
    if (j !== i) return e;
    const now = e.meters ?? 1000;
    const step = now < 1000 || (now === 1000 && !up) ? 100 : 500;
    return { ...e, meters: Math.min(50_000, Math.max(100, now + (up ? step : -step))) };
  });

/** Nome para quem não escreveu nenhum: a distância na corrida e, no resto, os músculos ("Peito e tríceps"). */
export const suggestedName = (exercises: PlanExercise[], modality: WorkoutModality = 'gym'): string =>
  (modality === 'run' ? (exercises.length > 0 ? `Corrida de ${distance(totalMeters(exercises))}` : '') : modality === 'gym' ? gymTitle(exercises.map((e) => ({ name: e.name, cardio: e.minutes }))) : muscleTitle(exercises.map((e) => e.name))).slice(0, MAX_PLAN_NAME);

/** Treino ao vivo montado pela ficha: o número de séries é dela, e a carga e as repetições são da última vez. Na primeira vez, as repetições são as da ficha. */
export const planSession = (plan: Plan, id: string, history: Activity[]): LiveSession => ({
  ...newSession(id),
  planId: plan.id,
  title: plan.name,
  items: plan.exercises.map((e): LiveItem => ({ ...newItem(e.name, history, e), ...(e.joined && { joined: true }) })),
});

/** O nome não basta para achar um exercício: a ficha pode ter o mesmo duas vezes. */
function keyed<T extends { name: string }>(list: T[]): Map<string, T> {
  const found = new Map<string, T>();
  for (const e of list) {
    let n = 0;
    while (found.has(`${sameName(e.name)} ${n}`)) n++;
    found.set(`${sameName(e.name)} ${n}`, e);
  }
  return found;
}

/** Em que bloco cada um está. */
function placesOf(list: { name: string; joined?: boolean }[]): Map<string, number> {
  const keys = [...keyed(list).keys()];
  return new Map(blocksOf(list).flatMap((block, n) => block.map((i): [string, number] => [keys[i], n])));
}

/** O que o treino teve de diferente da ficha. */
export type PlanChanges = {
  order: boolean;
  /** Fez junto o que a ficha tem separado, ou o contrário. `size` é o do maior bloco. */
  joined: { how: 'new' | 'split'; size: number } | null;
  /** Um exercício no lugar de outro. */
  swapped: { from: string; to: string }[];
  /** Exercícios que a pessoa tirou do treino. */
  removed: string[];
  /** Exercícios com mais ou menos séries. */
  sets: { name: string; from: number; to: number }[];
  /** Exercícios com drop-set que a ficha não tem. */
  drops: string[];
  added: PlanExercise[];
  /** Os novos que não cabem na ficha. */
  left: string[];
};

/** Uma mudança que vai para a ficha: toda ela, nada, ou só a destes exercícios. */
export type Chosen = boolean | string[];
/** Quais mudanças vão para a ficha. A ordem e o bi-set andam juntos: um não faz sentido sem o outro. */
export type Accept = { order: boolean; swapped: Chosen; removed: Chosen; sets: Chosen; drops: Chosen; added: Chosen };
const takes = (pick: Chosen, name: string) => (typeof pick === 'boolean' ? pick : pick.some((n) => sameName(n) === sameName(name)));

type Today = {
  /** Os exercícios do treino, na ordem. O que entrou no lugar de um da ficha tem a chave dele, para contar como o mesmo lugar. */
  items: Map<string, LiveItem>;
  places: Map<string, number>;
  /** Pela chave do que saiu: quem entrou e quantas séries o lugar teve hoje, com as feitas no antigo. */
  swaps: Map<string, { item: LiveItem; sets: number }>;
};

function todayOf(mine: Map<string, PlanExercise>, s: LiveSession): Today {
  const found = keyed(s.items);
  const places = placesOf(s.items);
  const instead = new Map<string, string>();
  for (const [key, item] of found) {
    if (!item.from || mine.has(key)) continue;
    const same = [...mine.keys()].filter((k) => sameName(mine.get(k)!.name) === sameName(item.from!) && !instead.has(k));
    const place = same.find((k) => !found.has(k)) ?? same[0];
    if (place) instead.set(place, key);
  }
  const alias = new Map([...instead].map(([place, key]) => [key, place]));
  const today: Today = { items: new Map(), places: new Map(), swaps: new Map() };
  const series = (key: string) => seriesOf(found.get(key)?.sets ?? []).length;
  for (const [key, item] of found) {
    // Trocado no meio: as séries que ele já tinha contam no lugar de quem entrou.
    if (instead.has(key)) continue;
    const place = alias.get(key) ?? key;
    today.items.set(place, item);
    today.places.set(place, places.get(key)!);
    if (alias.has(key)) today.swaps.set(place, { item, sets: clamp(series(key) + series(place), MAX_SETS) });
  }
  return today;
}

/** Exercícios feitos hoje que a ficha não tem, com as séries, as repetições e o drop-set de hoje. */
function newOnes(mine: Map<string, PlanExercise>, { items }: Today): Map<string, PlanExercise> {
  const found = new Map<string, PlanExercise>();
  for (const [key, item] of items) {
    const made = madeSets(item);
    if (mine.has(key) || made.length === 0) continue;
    if (item.cardio) {
      found.set(key, { name: item.name, sets: 1, reps: 1, minutes: clampMinutes(item.cardio.ms / 60_000) });
      continue;
    }
    const drops = seriesOf(item.sets).filter((serie) => serie.some((r) => r.done)).map((serie) => serie.filter((r) => r.done).length - 1);
    found.set(key, { name: item.name, sets: clamp(madeSeries(item), MAX_SETS), reps: clamp(made[0].reps, MAX_REPS), ...(drops.some((n) => n > 0) && { drops }) });
  }
  return found;
}

/** O drop-set da ficha mais o que foi feito hoje. Série a mais que a ficha não tem conta como a última. */
function withDrops(e: PlanExercise, item: LiveItem): PlanExercise {
  let next = e;
  seriesOf(item.sets).forEach((serie, k) => {
    const at = Math.min(k, e.sets - 1);
    const made = serie.filter((r) => r.drop && r.done).length;
    if (made > (next.drops?.[at] ?? 0)) next = { ...next, drops: dropped(next, at, made) };
  });
  return next;
}

/** Pular por hoje, não fazer uma série e não baixar a carga não são mudanças: valem só para o dia. */
export function planChanges(plan: Plan, s: LiveSession): PlanChanges {
  const mine = keyed(plan.exercises);
  const today = todayOf(mine, s);
  const fresh = [...newOnes(mine, today).values()];
  const room = Math.max(0, MAX_PLAN_EXERCISES - plan.exercises.length);
  const both = [...mine.keys()].filter((k) => today.items.has(k));
  const stayed = both.filter((k) => !today.swaps.has(k));
  const then = placesOf(plan.exercises);
  const pairs = (places: Map<string, number>) => both.map((k) => both.filter((o) => places.get(o) === places.get(k)));
  const [old, current] = [pairs(then), pairs(today.places)];
  const more = current.some((block, i) => block.some((k) => !old[i].includes(k)));
  const less = old.some((block, i) => block.some((k) => !current[i].includes(k)));
  return {
    order: [...today.items.keys()].filter((k) => mine.has(k)).join() !== both.join(),
    joined: more ? { how: 'new', size: Math.max(...current.map((b) => b.length)) } : less ? { how: 'split', size: Math.max(...old.map((b) => b.length)) } : null,
    swapped: [...today.swaps].map(([k, { item }]) => ({ from: mine.get(k)!.name, to: item.name })),
    removed: [...mine.keys()].filter((k) => !today.items.has(k)).map((k) => mine.get(k)!.name),
    sets: stayed
      .filter((k) => !today.items.get(k)!.skipped)
      .map((k) => ({ name: mine.get(k)!.name, from: mine.get(k)!.sets, to: seriesOf(today.items.get(k)!.sets).length }))
      .filter(({ from, to }) => from !== to),
    drops: stayed.filter((k) => withDrops(mine.get(k)!, today.items.get(k)!) !== mine.get(k)).map((k) => mine.get(k)!.name),
    added: fresh.slice(0, room),
    left: fresh.slice(room).map((e) => e.name),
  };
}

/** Tem algo para perguntar no fim do treino. */
export const hasChanges = (c: PlanChanges): boolean => c.order || c.joined !== null || [c.swapped, c.removed, c.sets, c.drops, c.added].some((list) => list.length > 0);

/**
 * Os exercícios da ficha com as mudanças que a pessoa aceitou. O que não está nos dois lugares entra depois de quem vinha antes dele;
 * o novo que ficou no fim do treino vai para o fim. Quem entra não separa um bi-set.
 */
export function updatedExercises(plan: Plan, s: LiveSession, accept: Accept): PlanExercise[] {
  const mine = keyed(plan.exercises);
  const { items, places: now, swaps } = todayOf(mine, s);
  const today = [...items.keys()];
  const then = placesOf(plan.exercises);
  const kept = [...mine.keys()].filter((k) => items.has(k) || !takes(accept.removed, mine.get(k)!.name));
  const fresh = [...newOnes(mine, { items, places: now, swaps })].slice(0, Math.max(0, MAX_PLAN_EXERCISES - mine.size)).filter(([, e]) => takes(accept.added, e.name));
  /** Onde os dois aparecem na ficha e no treino, vale o que a pessoa escolheu. */
  const together = (a: string, b: string) => {
    const same = (places: Map<string, number>) => (places.has(a) && places.has(b) ? places.get(a) === places.get(b) : undefined);
    return (accept.order ? (same(now) ?? same(then)) : (same(then) ?? same(now))) ?? false;
  };
  const result = accept.order ? today.filter((k) => mine.has(k)) : [...kept];
  const place = (key: string, order: string[]) => {
    if (result.includes(key)) return;
    const here = order.indexOf(key);
    const known = (k: string) => result.includes(k);
    const before = order.slice(0, here).filter(known);
    const pair = before.findLast((k) => together(k, key));
    const next = order.slice(here + 1).find((k) => known(k) && together(k, key));
    if (pair !== undefined || next !== undefined) {
      result.splice(pair !== undefined ? result.indexOf(pair) + 1 : result.indexOf(next!), 0, key);
      return;
    }
    let at = before.length === 0 ? 0 : result.indexOf(before[before.length - 1]) + 1;
    while (at > 0 && at < result.length && together(result[at - 1], result[at])) at++;
    result.splice(at, 0, key);
  };
  for (const key of kept) place(key, kept);
  for (const [key] of fresh) {
    if (today.slice(today.indexOf(key)).some((k) => result.includes(k)) || result.some((k) => together(k, key))) place(key, today);
    else result.push(key);
  }
  const all = new Map([...mine, ...fresh]);
  const list = result.map((key) => {
    const e = all.get(key)!;
    const item = items.get(key);
    if (!mine.has(key) || !item) return e;
    const swap = swaps.get(key);
    // O que entrou fica com as repetições e o drop-set que o lugar já tinha.
    if (swap) return takes(accept.swapped, e.name) ? { ...changeExercise([e], 0, { sets: swap.sets })[0], name: item.name } : e;
    const sized = !item.skipped && takes(accept.sets, e.name) ? changeExercise([e], 0, { sets: seriesOf(item.sets).length })[0] : e;
    return takes(accept.drops, e.name) ? withDrops(sized, item) : sized;
  });
  const blocks: number[][] = [];
  result.forEach((key, i) => {
    const block = blocks[blocks.length - 1];
    if (block && block.length < MAX_TOGETHER && block.every((k) => together(result[k], key))) block.push(i);
    else blocks.push([i]);
  });
  return fromBlocks(list, blocks);
}

/**
 * Registro de WOD ou de treino em casa já preenchido pela ficha. No registro, as repetições são a soma do treino inteiro:
 * no AMRAP e no EMOM ela só se sabe no fim, e a pessoa completa.
 */
export const planForm = (plan: Plan, id: string, now: Date): WorkoutForm => ({
  ...newForm(plan.modality as ManualModality, id, now),
  planId: plan.id,
  title: plan.name,
  format: plan.format ?? 'For Time',
  rounds: plan.rounds ? String(plan.rounds) : '',
  moves: plan.exercises.map((e) => {
    const total = plan.format === 'AMRAP' || plan.format === 'EMOM' ? 0 : e.reps * (plan.rounds ?? 1);
    return { name: e.name, reps: total > 0 ? String(total) : '' };
  }),
});
