import { deleteField, doc, increment, onSnapshot, serverTimestamp, setDoc, updateDoc, type DocumentData } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { notify } from '@/components/toast';
import { firebase, isFirebaseConfigured } from '@/lib/firebase';
import { EMPTY_ANSWERS, type Answers } from '@/onboarding/flow';
import { list, num, remote, text, type Loaded, type Remote } from '@/profile/data';
import { isDemo, useDemo } from '@/profile/demo';
import { useMyWeights } from '@/profile/weight-store';
import { blankDiet, CHANGES, EMPTY_DAY, isKind, isTime, MAX_ITEMS, MAX_MEALS, MAX_OPTIONS, MAX_WATER, MEAL_KINDS, sortMeals, type Change, type Day, type Diet, type Eaten, type Goals, type Meal, type MealKind, type Wishes } from './diet';
import { plannedOf, routineFrom, sameRoutine, toRoutine, type Planned } from './routine';
import { avoidOf, OWN, settled, sumOf, type Avoid, type Item, type Values } from './foods';
import { needsFromAnswers } from './needs';

/**
 * A dieta mora em users/{uid}/private/diet, e o que a pessoa comeu e bebeu, em users/{uid}/diary/{aaaa-mm-dd}. Só ela lê.
 * As telas mudam na hora: o Firestore guarda no aparelho e sobe quando dá.
 */
const dietDoc = (uid: string) => doc(firebase().db, 'users', uid, 'private', 'diet');
const foodsDoc = (uid: string) => doc(firebase().db, 'users', uid, 'private', 'foods');
const dayDoc = (uid: string, day: string) => doc(firebase().db, 'users', uid, 'diary', day);

const failed = () => notify('Não deu para salvar. Confira a internet.', { bad: true });
/** Termina quando o servidor responde. As telas não esperam: o Firestore já mostra a mudança. */
const send = (work: Promise<void>): Promise<void> => work.catch(failed);

// ---------- Ler do banco ----------

const toValues = (v: unknown): Values | undefined => (Array.isArray(v) && v.length === 5 && v.every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0) ? (v as Values) : undefined);
export function toItem(d: DocumentData): Item | null {
  const grams = num(d.grams);
  const v = toValues(d.v);
  if (!text(d.food) || grams === null || grams <= 0 || (d.food === OWN && !v)) return null;
  return settled({ food: text(d.food), grams, unit: num(d.unit), ...(text(d.brand) && { brand: text(d.brand) }), ...(v && { v }), ...(text(d.name) && { name: text(d.name) }) });
}
const toItems = (v: unknown) => list(v).map(toItem).filter((i): i is Item => i !== null).slice(0, MAX_ITEMS);

function toMeal(d: DocumentData): Meal | null {
  if (!text(d.id) || !isKind(d.kind)) return null;
  return {
    id: text(d.id), kind: d.kind, name: text(d.name) || MEAL_KINDS[d.kind].name, time: isTime(d.time) ? d.time : MEAL_KINDS[d.kind].time,
    options: list(d.options).filter((o) => text(o.id)).slice(0, MAX_OPTIONS).map((o) => ({ id: text(o.id), items: toItems(o.items), ...(o.own === true && { own: true as const }) })),
  };
}
const among = <T extends string>(all: readonly T[], v: unknown): T | '' => all.find((x) => x === v) ?? '';
/** As respostas da conversa. Fora do formato, a pergunta fica sem resposta. */
function toWishes(d: DocumentData): Wishes {
  const said = Object.entries((d.said ?? {}) as Record<string, unknown>).filter(([, v]) => text(v)).map(([k, v]) => [k, text(v)]);
  return {
    likes: words(d.likes), no: words(d.no), never: words(d.never), cheap: d.cheap === true, said: Object.fromEntries(said) as Wishes['said'],
    fruit: among(['almoco', 'lanche', 'nao'], d.fruit), sweet: among(['almoco', 'jantar', 'nao'], d.sweet), day: among(['marmita', 'casa', 'fora'], d.day),
  };
}
const toDiet = (d: DocumentData): Diet => ({
  // Quem arrumou a pilha à mão em uma versão antiga volta à ordem do relógio.
  meals: sortMeals(list(d.meals).map(toMeal).filter((m): m is Meal => m !== null).slice(0, MAX_MEALS)),
  changes: (Array.isArray(d.changes) ? d.changes : []).filter((c): c is Change => CHANGES.some((x) => x.id === c)),
  ...(d.wishes && { wishes: toWishes(d.wishes as DocumentData) }),
});
function toDay(d: DocumentData | undefined): Day {
  const eaten: Record<string, Eaten> = {};
  for (const [id, e] of Object.entries((d?.eaten ?? {}) as Record<string, DocumentData>)) {
    const v = toValues(e?.v);
    if (v) eaten[id] = { name: text(e.name), items: toItems(e.items), v, at: num(e.at) ?? 0, ...(text(e.option) && { option: text(e.option) }) };
  }
  return { water: num(d?.water) ?? 0, eaten };
}

// ---------- Exemplo ----------

/** No desenvolvimento, com os dados de exemplo ligados, tudo fica só na memória. */
type Memory = { routine: Planned[] | null; diet: Diet | null; days: Record<string, Day>; foods: Record<string, OwnFood> };
let memory: Memory = { routine: null, diet: null, days: {}, foods: {} };
const listeners = new Set<() => void>();
const remember = (next: Partial<Memory>) => {
  memory = { ...memory, ...next };
  listeners.forEach((l) => l());
};
const useMemory = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => memory,
    () => memory,
  );
const inMemory = (uid: string | undefined): uid is undefined => isDemo() || !uid || !isFirebaseConfigured;

// ---------- Quem é a pessoa ----------

export type Eater = { routine: Planned[]; kinds: MealKind[]; goals: Goals; waterMl: number | null; avoid: Avoid };
/** Os números de exemplo são os mesmos do vídeo aprovado: não vêm de ninguém. */
const DEMO_ANSWERS: Answers = {
  ...EMPTY_ANSWERS, bodyConsent: true, sex: 'masculino', birth: { day: 12, month: 4, year: 2000 }, heightCm: 176, weightKg: 78, goal: 'recomposicao', modalities: ['gym'], days: [0, 1, 3, 4], minutes: 60, activity: 'misto',
  routine: routineFrom(['cafe', 'almoco', 'lanche', 'jantar']),
};
function eaterFrom(a: Answers): Eater {
  const needs = needsFromAnswers(a, new Date());
  return {
    routine: a.routine, kinds: [...new Set(a.routine.map((m) => m.kind))], avoid: avoidOf(a.dietStyle, a.restrictions, a.allergies), waterMl: needs?.waterMl ?? null,
    goals: needs && { kcal: needs.kcal, proteinG: needs.proteinG, carbsG: needs.carbsG, fatG: needs.fatG },
  };
}

const words = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
/** Sem altura e peso não há metas: as opções vêm na porção comum. */
const toAnswersOf = (g: DocumentData, b: DocumentData) =>
  ({
    ...EMPTY_ANSWERS, ...g, ...b, routine: toRoutine(g.routine, g.meals), restrictions: words(g.restrictions), modalities: words(g.modalities), allergies: words(b.allergies),
    birth: num(g.birth?.year) ? g.birth : EMPTY_ANSWERS.birth, bodyConsent: num(b.heightCm) !== null && num(b.weightKg) !== null,
  }) as Answers;

/** As respostas do cadastro com o peso mais novo. É daqui que saem as metas, pela mesma conta das outras telas. */
export function useEater(uid: string | undefined): Remote<Eater> {
  const demo = useDemo();
  const [general, setGeneral] = useState<Loaded<DocumentData> | null>(null);
  const [body, setBody] = useState<Loaded<DocumentData> | null>(null);
  const weights = useMyWeights(uid);
  const { routine } = useMemory();
  useEffect(() => {
    if (!uid) return;
    // Ao vivo: mudar o objetivo ou a altura em Meus dados muda as metas aqui.
    const stops = ([['onboarding', setGeneral], ['body', setBody]] as const).map(([id, set]) =>
      onSnapshot(doc(firebase().db, 'users', uid, 'private', id), (snap) => set({ uid, value: snap.data() ?? {} }), () => set({ uid, error: true })),
    );
    return () => stops.forEach((stop) => stop());
  }, [uid]);
  const latest = weights.status === 'ready' ? weights.value?.entries.at(-1)?.weightKg : undefined;
  const [g, b] = [remote(general, uid), remote(body, uid)];
  const answers = useMemo(() => (demo ? { ...DEMO_ANSWERS, ...(routine && { routine }) } : g.status === 'ready' && b.status === 'ready' ? toAnswersOf(g.value, b.value) : null), [demo, routine, g, b]);
  const eater = useMemo(() => answers && eaterFrom(!demo && latest ? { ...answers, weightKg: latest } : answers), [answers, demo, latest]);
  if (eater) return { status: 'ready', value: eater };
  return g.status === 'error' || b.status === 'error' ? { status: 'error' } : { status: 'loading' };
}

// ---------- Dieta ----------

/** A dieta da pessoa. `null`: ela ainda não tem uma. */
export function useSavedDiet(uid: string | undefined): Remote<Diet | null> {
  const demo = useDemo();
  const { diet } = useMemory();
  const [state, setState] = useState<Loaded<Diet | null> | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      dietDoc(uid),
      { includeMetadataChanges: true },
      // Sem internet, "não existe" pode ser só falta de cópia no aparelho.
      (snap) => setState(!snap.exists() && snap.metadata.fromCache ? { uid, error: true } : { uid, value: snap.exists() ? toDiet(snap.data()) : null }),
      () => setState({ uid, error: true }),
    );
  }, [uid]);
  return demo || !uid ? { status: 'ready', value: diet } : remote(state, uid);
}

/** Troca a dieta inteira: é um documento só, pequeno. A ordem das refeições é a que a pessoa deu. */
export function saveDiet(uid: string | undefined, diet: Diet) {
  if (inMemory(uid)) return remember({ diet });
  void send(setDoc(dietDoc(uid), { ...diet, updatedAt: serverTimestamp() }));
}

/** A rotina nova. O cadastro também guarda os tipos: é o que as versões antigas do app leem. */
export function saveRoutine(uid: string | undefined, routine: Planned[]) {
  if (inMemory(uid)) return remember({ routine });
  void send(setDoc(doc(firebase().db, 'users', uid, 'private', 'onboarding'), { routine, meals: [...new Set(routine.map((m) => m.kind))] }, { merge: true }));
}

/** A dieta e quem a come. Na primeira vez, as refeições do cadastro vêm em branco: quem tem plano monta conversando com o Leon. */
export function useDiet(uid: string | undefined): { diet: Remote<Diet>; eater: Remote<Eater> } {
  const saved = useSavedDiet(uid);
  const eater = useEater(uid);
  const born = useRef(false);
  const missing = saved.status === 'ready' && saved.value === null;
  const who = eater.status === 'ready' ? eater.value : null;
  useEffect(() => {
    if (!missing || !who || born.current) return;
    born.current = true;
    saveDiet(uid, blankDiet(who.routine));
  }, [missing, uid, who]);
  // As refeições da dieta são a rotina: o que muda em uma tela vale na outra, e o cadastro guarda a cópia. Uma tentativa por mudança.
  const copied = useRef('');
  const meals = saved.status === 'ready' ? saved.value?.meals : undefined;
  useEffect(() => {
    if (!who || !meals?.length) return;
    const routine = plannedOf(meals);
    const mark = JSON.stringify(routine);
    if (sameRoutine(routine, who.routine) || copied.current === mark) return;
    copied.current = mark;
    saveRoutine(uid, routine);
  }, [meals, uid, who]);
  const diet: Remote<Diet> = saved.status !== 'ready' ? saved : saved.value ? { status: 'ready', value: saved.value } : eater.status === 'error' ? { status: 'error' } : { status: 'loading' };
  return { diet, eater };
}

// ---------- O dia ----------

export function useDiary(uid: string | undefined, day: string): Remote<Day> {
  const demo = useDemo();
  const { days } = useMemory();
  const key = `${uid} ${day}`;
  const [state, setState] = useState<Loaded<Day> | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(dayDoc(uid, day), (snap) => setState({ uid: key, value: toDay(snap.data()) }), () => setState({ uid: key, error: true }));
  }, [day, key, uid]);
  return demo || !uid ? { status: 'ready', value: days[day] ?? EMPTY_DAY } : remote(state, key);
}

const changeDay = (day: string, change: (d: Day) => Day) => remember({ days: { ...memory.days, [day]: change(memory.days[day] ?? EMPTY_DAY) } });

/** `now` é quanto já havia: o total não passa do limite nem fica negativo. */
export async function addWater(uid: string | undefined, day: string, ml: number, now: number): Promise<void> {
  const by = Math.round(Math.min(MAX_WATER - now, Math.max(-now, ml)));
  if (by === 0) return;
  if (inMemory(uid)) return changeDay(day, (d) => ({ ...d, water: d.water + by }));
  await send(setDoc(dayDoc(uid, day), { water: increment(by), updatedAt: serverTimestamp() }, { merge: true }));
}

/** Marca o que a pessoa comeu, com os valores de agora. `id` é o da refeição ou, fora delas, um novo. */
export async function eat(uid: string | undefined, day: string, id: string, meal: Pick<Eaten, 'name' | 'items' | 'option'> & { at?: number }): Promise<void> {
  // Vazio, e não ausente: o que já estava gravado no lugar precisa sair.
  const eaten: Eaten = { ...meal, option: meal.option ?? '', v: sumOf(meal.items).map((n) => Math.round(n * 10) / 10) as Values, at: meal.at ?? Date.now() };
  if (inMemory(uid)) return changeDay(day, (d) => ({ ...d, eaten: { ...d.eaten, [id]: eaten } }));
  await send(setDoc(dayDoc(uid, day), { eaten: { [id]: eaten }, updatedAt: serverTimestamp() }, { merge: true }));
}
export function uneat(uid: string | undefined, day: string, id: string) {
  if (inMemory(uid)) return changeDay(day, (d) => ({ ...d, eaten: Object.fromEntries(Object.entries(d.eaten).filter(([k]) => k !== id)) }));
  void send(updateDoc(dayDoc(uid, day), { [`eaten.${id}`]: deleteField(), updatedAt: serverTimestamp() }));
}

// ---------- Alimentos da pessoa ----------

/** O que ela cadastrou à mão, pelo código de barras ou não. Valores por 100 g. */
export type OwnFood = { name: string; v: Values };
export function useOwnFoods(uid: string | undefined): Record<string, OwnFood> {
  const demo = useDemo();
  const { foods } = useMemory();
  const [state, setState] = useState<Loaded<Record<string, OwnFood>> | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      foodsDoc(uid),
      (snap) => {
        const found = Object.entries((snap.data()?.items ?? {}) as Record<string, DocumentData>).flatMap(([id, d]) => {
          const v = toValues(d?.v);
          return v && text(d.name) ? [[id, { name: text(d.name), v }] as const] : [];
        });
        setState({ uid, value: Object.fromEntries(found) });
      },
      () => setState({ uid, error: true }),
    );
  }, [uid]);
  const mine = remote(state, uid);
  return demo || !uid ? foods : mine.status === 'ready' ? mine.value : {};
}
export function saveOwnFood(uid: string | undefined, id: string, food: OwnFood) {
  if (inMemory(uid)) return remember({ foods: { ...memory.foods, [id]: food } });
  void send(setDoc(foodsDoc(uid), { items: { [id]: food }, updatedAt: serverTimestamp() }, { merge: true }));
}
export const ownItem = (food: OwnFood, grams = 100): Item => ({ food: OWN, name: food.name, v: food.v, grams, unit: null });

/** Troca o que está anotado em uma refeição do dia. Sem nada, ela volta a estar por comer. */
export const setEaten = (uid: string | undefined, day: string, id: string, meal: Parameters<typeof eat>[3]) => (meal.items.length ? eat(uid, day, id, meal) : uneat(uid, day, id));
