/**
 * A conversa com o Leon: o que ele pergunta, o que vai para a IA e como a resposta vira a dieta da pessoa. Lógica pura, com testes em
 * talk.test.ts. O servidor confere a resposta antes (ponte/dieta.ts); aqui as alergias são conferidas de novo e as porções, acertadas.
 */
import { blankDiet, buildDiet, CHANGES, isKind, isTime, MAX_ITEMS, MAX_MEALS, MAX_OPTIONS, MEAL_KINDS, newKey, ownOptions, placed, sortMeals, withOwn, type Change, type Diet, type Goals, type Meal, type MealKind, type Option, type Wishes } from './diet.ts';
import { type Planned } from './routine.ts';
import { fitDiet, type Picked } from './fit.ts';
import { FOODS } from './food-list.ts';
import { allowed, foodOf, foodOfItem, OWN, snap, type Avoid, type Food, type Item, type Tag } from './foods.ts';

// ---------- As perguntas ----------

export type StepId = 'likes' | 'no' | 'shrimp' | 'fruit' | 'sweet' | 'day' | 'more';
export const NO_WISHES: Wishes = { likes: [], no: [], fruit: '', sweet: '', day: '', cheap: false, said: {}, never: [] };
export const MAX_SAID = 200;

type Choice = { id: string; label: string; food: string };
const LIKES: Choice[] = [
  { id: 'frango', label: 'Frango', food: 'frango-grelhado' }, { id: 'ovo', label: 'Ovo', food: 'ovo-cozido' }, { id: 'peixe', label: 'Peixe', food: 'tilapia' }, { id: 'arroz', label: 'Arroz', food: 'arroz-branco' },
  { id: 'feijao', label: 'Feijão', food: 'feijao-carioca' }, { id: 'macarrao', label: 'Macarrão', food: 'macarrao' }, { id: 'batata-doce', label: 'Batata-doce', food: 'batata-doce' }, { id: 'queijo', label: 'Queijo', food: 'queijo-minas' },
  { id: 'carne', label: 'Carne', food: 'patinho' }, { id: 'cuscuz', label: 'Cuscuz', food: 'cuscuz-de-milho' }, { id: 'tapioca', label: 'Tapioca', food: 'tapioca' }, { id: 'lentilha', label: 'Lentilha', food: 'lentilha' }, { id: 'mandioca', label: 'Mandioca', food: 'mandioca' },
  { id: 'grao', label: 'Grão-de-bico', food: 'grao-de-bico' }, { id: 'brocolis', label: 'Brócolis', food: 'brocolis' }, { id: 'abacate', label: 'Abacate', food: 'abacate' }, { id: 'tofu', label: 'Tofu', food: 'tofu-firme' },
];
/** As nove comidas da primeira pergunta. Quem não pode com uma vê outra no lugar. */
export const likesFor = (avoid: Avoid) => LIKES.filter((c) => allowed(foodOf(c.food)!, avoid)).slice(0, 9);

type No = { id: string; label: string; tags?: Tag[]; foods?: string[]; /** Como ela escreveria. */ word: RegExp };
const NOS: No[] = [
  { id: 'peixe', label: 'Peixe', tags: ['peixe'], word: /peixes?/ }, { id: 'figado', label: 'Fígado', foods: ['figado-bovino', 'figado-de-frango'], word: /figado/ }, { id: 'cebola', label: 'Cebola', foods: ['cebola'], word: /cebolas?/ },
  { id: 'leite', label: 'Leite', tags: ['leite', 'leiteSL'], word: /leite/ }, { id: 'jilo', label: 'Jiló', foods: ['jilo'], word: /jilo/ }, { id: 'camarao', label: 'Camarão', tags: ['mar'], word: /camarao|frutos do mar/ },
];
export const ANYTHING = 'tudo';
/** O que oferecer em "não come": nada que ela já não possa ou que tenha acabado de escolher. */
export const nosFor = (avoid: Avoid, likes: string[]) => NOS.filter((n) => n.id !== 'camarao' && !likes.includes(n.id) && !(n.id === 'leite' && likes.includes('queijo')) && !n.tags?.every((t) => avoid.has(t)));

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** As comidas conhecidas que ela escreveu. "Carne de porco" não é "carne", nem "peixe cru" é todo peixe: só vale a palavra sozinha. */
export function heard(text: string): string[] {
  const said = plain(text);
  if (/\b(menos|exceto|so nao|adoro|amo)\b/.test(said)) return [];
  return NOS.filter((n) => new RegExp(`\\b(?:${n.word.source})\\b(?=\\s*(?:$|[,.;!/]|e\\b|nem\\b|ou\\b))`).test(said)).map((n) => n.id);
}

export type Eats = { kinds: MealKind[]; goals: Goals; avoid: Avoid };
const CHOCOLATE = ['chocolate-ao-leite', 'chocolate-amargo'];
/** As perguntas desta pessoa. A do camarão só aparece para quem não come peixe; a do chocolate, para quem pode. */
export function stepsOf(w: Wishes, { kinds, avoid }: Eats): StepId[] {
  const steps: StepId[] = ['likes', 'no'];
  if (w.no.includes('peixe') && !avoid.has('mar')) steps.push('shrimp');
  steps.push('fruit');
  if ((kinds.includes('almoco') || kinds.includes('jantar')) && CHOCOLATE.some((c) => allowed(foodOf(c)!, avoidWith(avoid, w)))) steps.push('sweet');
  return [...steps, 'day', 'more'];
}
/** Quanto da conversa já foi. */
export const shareOf = (steps: StepId[], at: number) => 0.06 + (0.86 * at) / Math.max(1, steps.length - 1);

/** Uma resposta sobre uma refeição que ela não faz não vale mais. */
export const answeredFor = (w: Wishes, kinds: MealKind[]): Wishes => ({
  ...w, sweet: (w.sweet === 'almoco' || w.sweet === 'jantar') && !kinds.includes(w.sweet) ? '' : w.sweet, fruit: w.fruit === 'almoco' && !kinds.includes('almoco') ? '' : w.fruit,
});

/** Nada escolhido nem escrito ainda: a seta não leva a lugar nenhum. */
export function answered(w: Wishes, step: StepId): boolean {
  if (w.said[step]?.trim()) return true;
  if (step === 'likes') return w.likes.length > 0;
  if (step === 'no') return w.no.length > 0;
  if (step === 'day') return w.day !== '' || w.cheap;
  return step === 'fruit' ? w.fruit !== '' : step === 'sweet' ? w.sweet !== '' : step === 'shrimp';
}

// ---------- O que vale ----------

const noTags = (w: Wishes): Tag[] => NOS.filter((n) => w.no.includes(n.id)).flatMap((n) => n.tags ?? []);
/** As alergias e restrições do cadastro, com o que ela recusou na conversa. */
export const avoidWith = (avoid: Avoid, w: Wishes | undefined): Avoid => (w ? new Set([...avoid, ...noTags(w)]) : avoid);
const neverOf = (w: Wishes) => [...new Set([...w.never, ...NOS.filter((n) => w.no.includes(n.id)).flatMap((n) => n.foods ?? [])])];
const isFruit = (f: Food) => f.group === 'fruta' && f.id !== 'limao';
/** Este alimento pode entrar em uma sugestão para ela. */
export const suits = (f: Food, avoid: Avoid, w: Wishes) => allowed(f, avoidWith(avoid, w)) && !neverOf(w).includes(f.id) && !(w.fruit === 'nao' && isFruit(f));

const DAY = { marmita: 'Faz marmita', casa: 'Cozinha na hora', fora: 'Come fora' } as const;
const ABOUT: Record<StepId, string> = { likes: 'O que não pode faltar', no: 'O que não come', shrimp: 'Sobre camarão', fruit: 'Sobre fruta', sweet: 'Sobre chocolate', day: 'Sobre o dia', more: 'Pediu também' };
const ORDER: StepId[] = ['likes', 'no', 'shrimp', 'fruit', 'sweet', 'day', 'more'];
const labels = (all: { id: string; label: string }[], ids: string[]) => all.filter((c) => ids.includes(c.id)).map((c) => c.label);
const and = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : (names[0] ?? ''));
const lower = (s: string) => (s[0] ?? '').toLowerCase() + s.slice(1);

/** As respostas de toque, em frases para a IA. */
function wishLines(w: Wishes): string[] {
  const [likes, no] = [labels(LIKES, w.likes), labels(NOS, w.no)];
  return [
    likes.length > 0 && `Não pode faltar: ${and(likes)}.`, no.length > 0 && `Não come: ${and(no)}.`, w.no.includes(ANYTHING) && 'Come de tudo.',
    w.day && `${DAY[w.day]}.`, w.cheap && 'Quer gastar pouco.',
  ].filter((x): x is string => Boolean(x));
}
const saidLines = (w: Wishes) => ORDER.flatMap((id) => (w.said[id]?.trim() ? [`${ABOUT[id]}: ${w.said[id]!.trim()}`] : []));

const beforeOf = (m: Meal) => m.options.map((o) => [...new Set(o.items.map((i) => i.food))].filter((id) => foodOf(id))).filter((ids) => ids.length > 0);
/** O pedido à IA. Só leva as metas do dia, as refeições e o que ela come ou não: nada de nome, e-mail, peso, altura ou idade. */
export function orderFor(w: Wishes, { goals, avoid }: Eats, meals: Meal[], change?: { text: string; chips: Change[] }): string {
  const tags = new Set<Tag>(avoidWith(avoid, w));
  if (change?.chips.includes('sem_frango')) tags.add('frango');
  if (change?.chips.includes('sem_leite')) tags.add('leite').add('leiteSL');
  const asked = change ? labels(CHANGES, change.chips) : [];
  return JSON.stringify({
    live: true, mode: change ? 'mudar' : 'montar',
    goals: goals && { kcal: goals.kcal, p: goals.proteinG, c: goals.carbsG, f: goals.fatG },
    meals: meals.map((m) => ({
      kind: m.kind, time: m.time,
      // Montando de novo, vai o que ela já tinha, para a dieta nova ser outra.
      ...(!change && beforeOf(m).length > 0 && { before: beforeOf(m) }),
      ...(change && { now: m.options.map((o) => o.items.filter((i) => foodOf(i.food)).map(({ food, grams }) => ({ food, grams: Math.round(grams) }))) }),
    })),
    avoid: [...tags], never: neverOf(w),
    // Ao mudar, o que ela disse antes sobre fruta e doce vira só uma lembrança: o pedido novo manda.
    fruit: w.fruit, sweet: w.sweet,
    wishes: [...(asked.length ? [`Pediu agora: ${asked.join(', ')}.`] : []), ...wishLines(w), ...(change ? saidLines(w).map((s) => `Já tinha dito. ${s}`) : [])].slice(0, 12),
    typed: change ? [change.text.trim()].filter(Boolean) : saidLines(w),
  });
}

// ---------- A resposta ----------

type Answer = { meals: { meal: string; kind: MealKind; time: string; options: Picked[][] }[]; gone: string[]; never: string[]; note: string };
const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const words = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export function answerOf(text: unknown): Answer | null {
  try {
    const d = JSON.parse(String(text)) as Record<string, unknown>;
    const meals = list(d.meals).flatMap((m) => (isKind(m.kind) ? [{
      meal: String(m.meal), kind: m.kind, time: isTime(m.time) ? m.time : '',
      options: (Array.isArray(m.options) ? m.options : []).slice(0, MAX_OPTIONS).map((o) => list(o).flatMap((x): Picked[] => (typeof x.food === 'string' && foodOf(x.food) && typeof x.grams === 'number' && x.grams > 0 ? [{ food: x.food, grams: x.grams }] : [])).slice(0, MAX_ITEMS)),
    }] : []));
    return { meals, gone: words(d.gone), never: words(d.never).filter((id) => foodOf(id)), note: typeof d.note === 'string' ? d.note : '' };
  } catch {
    return null;
  }
}

/** Uma refeição que já ficou pronta enquanto a IA monta o resto. */
export type Part = { meal: string; kind: MealKind; foods: string[] };
/** As notícias do meio do caminho. `null`: já é a resposta. */
export function partsOf(text: unknown): Part[] | null {
  try {
    const d = JSON.parse(String(text)) as Record<string, unknown>;
    return Array.isArray(d.parts) ? list(d.parts).flatMap((p) => (isKind(p.kind) ? [{ meal: String(p.meal), kind: p.kind, foods: words(p.foods).filter((id) => foodOf(id)) }] : [])) : null;
  } catch {
    return null;
  }
}

/** As refeições para a conversa: as da dieta. Sem nenhuma lá, as da última rotina. */
export const routineOf = (meals: Meal[], routine: Planned[]): Meal[] =>
  meals.length ? meals : blankDiet(routine).meals;

const roomOf = (meals: { kind: MealKind }[], avoid: Avoid, w: Wishes) => ({ kinds: meals.map((m) => m.kind), ok: (f: Food) => suits(f, avoid, w) });
/** A dieta nova, nas mesmas refeições que ela já tinha, com as opções que ela mesma fez. `null` se a resposta não serve. */
export function dietFrom(answer: Answer, w: Wishes, who: Eats, meals: Meal[]): Diet | null {
  const wishes: Wishes = { ...w, never: [...new Set([...w.never, ...answer.never])] };
  const found = meals.map((_, i) => answer.meals.find((m) => m.meal === `m${i + 1}`));
  if (found.some((m) => !m?.options.length)) return null;
  const fit = fitDiet(found.map((m) => m!.options.map((o) => o.filter((x) => suits(foodOf(x.food)!, who.avoid, wishes)))), who.goals, roomOf(meals, who.avoid, wishes));
  if (fit.some((options) => options.some((items) => items.length === 0))) return null;
  return { meals: sortMeals(meals.map((m, i) => ({ ...m, time: found[i]!.time || m.time, options: withOwn(fit[i]!.map((items) => ({ id: newKey(), items })), ownOptions(m)) }))), changes: [], wishes };
}

/** Pediu outra dieta inteira, e não só uma troca: quase nada é o que era. Aí as porções são acertadas para a meta, como em uma dieta nova. */
function refit(before: Diet, all: Meal[], goals: Goals, ok: (f: Food) => boolean): Meal[] {
  // As opções que ela fez ficam de fora: nem contam, nem mudam de tamanho.
  const meals = all.map((m) => ({ ...m, options: m.options.filter((o) => !o.own) }));
  const back = (now: Meal[]) => now.map((m, i) => ({ ...m, options: withOwn(m.options, ownOptions(all[i]!)) }));
  const kept = meals.flatMap((m) => m.options.flatMap((o) => o.items.map((i) => before.meals.some((x) => x.id === m.id && x.options.some((y) => y.items.some((z) => z.food === i.food))))));
  if (!goals || kept.filter(Boolean).length > kept.length * 0.4 || meals.some((m) => m.options.some((o) => o.items.some((i) => i.food === OWN)))) return all;
  const fit = fitDiet(meals.map((m) => m.options.map((o) => o.items)), goals, { kinds: meals.map((m) => m.kind), ok });
  return back(meals.map((m, i) => ({ ...m, options: m.options.map((o, k) => ({ ...o, items: fit[i]![k]! })) })));
}

const sameItem = (a: Item, b: Item) => a.food === b.food && a.name === b.name;
/** As opções que ela fez aceitam uma troca que ela pediu, mas não viram outro prato nem somem. */
function keepOwn(options: Option[], old: Meal): Option[] {
  const mine = ownOptions(old).map((o) => {
    const now = options.find((x) => x.id === o.id);
    const stays = o.items.filter((i) => now?.items.some((j) => sameItem(i, j))).length;
    return now && stays >= o.items.length / 2 ? { ...o, items: now.items } : o;
  });
  return withOwn(options.filter((o) => !mine.some((x) => x.id === o.id)), mine);
}

/** A dieta com o que ela pediu para mudar. O que a IA não mexeu fica igual: marca, medida, nome e alimentos que ela mesma cadastrou. */
export function dietChanged(answer: Answer, diet: Diet, who: Eats, chips: Change[]): Diet | null {
  const before = diet.wishes ?? NO_WISHES;
  const wishes: Wishes = { ...before, never: [...new Set([...before.never, ...answer.never])] };
  const tags = new Set<Tag>([...avoidWith(who.avoid, before), ...(chips.includes('sem_frango') ? (['frango'] as Tag[]) : []), ...(chips.includes('sem_leite') ? (['leite', 'leiteSL'] as Tag[]) : [])]);
  const optionsOf = (options: Picked[][], old?: Meal) => options.flatMap((foods, k) => {
    const had = old?.options[k];
    const items = foods.flatMap(({ food, grams }): Item[] => {
      const f = foodOf(food)!;
      const same = had?.items.find((i) => i.food === food);
      if (same && Math.abs(same.grams - grams) < 1) return [same];
      if (!allowed(f, tags) || neverOf(wishes).includes(food)) return [];
      // A marca que ela escolheu continua valendo, só que em outra quantidade.
      return [{ ...(same?.brand && { brand: same.brand, ...(same.v && { v: same.v }) }), food, ...snap(f, grams) }];
    });
    const all = [...items, ...(had?.items.filter((i) => i.food === OWN) ?? [])].slice(0, MAX_ITEMS);
    return all.length ? [{ id: had?.id ?? newKey(), items: all }] : [];
  });
  const kept = diet.meals.flatMap((m, i): Meal[] => {
    const now = answer.meals.find((x) => x.meal === `m${i + 1}`);
    if (!now) return answer.gone.includes(`m${i + 1}`) ? [] : [m];
    const options = optionsOf(now.options, m);
    return options.length ? [{ ...m, time: now.time || m.time, options: keepOwn(options, m) }] : [m];
  });
  const fresh = answer.meals.filter((x) => isKind(x.meal)).flatMap((x): Meal[] => {
    const options = optionsOf(x.options);
    return options.length ? [{ id: newKey(), kind: x.kind, ...MEAL_KINDS[x.kind], ...(x.time && { time: x.time }), options }] : [];
  });
  const meals = refit(diet, fresh.reduce(placed, kept).slice(0, MAX_MEALS), who.goals, (f) => allowed(f, tags) && suits(f, who.avoid, wishes));
  return meals.length ? { meals, changes: [...new Set([...diet.changes, ...chips])], wishes } : null;
}

/** O que havia no lugar desta opção: ela mesma ou, se é nova, a que estava na posição e saiu. */
function wasThere(old: Meal | undefined, now: Meal, k: number): Item[] {
  const same = old?.options.find((o) => o.id === now.options[k]!.id);
  const there = old?.options[k];
  return (same ?? (there && !now.options.some((o) => o.id === there.id) ? there : undefined))?.items ?? [];
}
export type News = { meal: string; was: Item | null; now: Item };
/** O que muda, para ela ver antes de aceitar: a comida nova no lugar da antiga, ou a mesma em outra quantidade. */
export function newsOf(before: Diet, after: Diet): News[] {
  const seen = new Set<string>();
  return after.meals.flatMap((meal) => {
    const old = before.meals.find((m) => m.id === meal.id);
    return meal.options.flatMap((option, k) => {
      const had = wasThere(old, meal, k);
      const gone = had.filter((i) => !option.items.some((j) => sameItem(i, j)));
      return option.items.flatMap((now): News[] => {
        const mine = had.find((i) => sameItem(i, now));
        if (mine && Math.abs(mine.grams - now.grams) < 1) return [];
        const key = `${meal.id} ${now.food} ${now.grams}`;
        if (seen.has(key)) return [];
        seen.add(key);
        if (mine) return [{ meal: meal.name, was: mine, now }];
        const group = foodOfItem(now).group;
        const at = Math.max(gone.findIndex((i) => foodOfItem(i).group === group), gone.length === 1 ? 0 : -1);
        return [{ meal: meal.name, was: at >= 0 ? gone.splice(at, 1)[0]! : null, now }];
      });
    });
  });
}
/** As comidas que só saíram, sem nada no lugar. */
export function lostOf(before: Diet, after: Diet): { meal: string; item: Item }[] {
  const news = newsOf(before, after);
  return after.meals.flatMap((meal) => {
    const old = before.meals.find((m) => m.id === meal.id);
    return meal.options.flatMap((option, k) => wasThere(old, meal, k).filter((i) => !option.items.some((j) => sameItem(i, j)) && !news.some((n) => n.meal === meal.name && n.was === i)).map((item) => ({ meal: meal.name, item })));
  }).filter((x, i, all) => all.findIndex((y) => y.meal === x.meal && y.item.food === x.item.food) === i);
}

/** Sem a IA, as refeições prontas do aplicativo, já sem o que ela recusou. */
export function readyDiet(w: Wishes, who: Eats, meals: Meal[]): Diet {
  const kinds = [...new Set(meals.map((m) => m.kind))];
  const made = buildDiet(kinds, who.goals, avoidWith(who.avoid, w), w.cheap ? ['barata'] : [], meals);
  // Dois lanches no dia: o segundo começa pela outra opção.
  const again = (m: Meal, i: number) => meals.findIndex((x) => x.kind === m.kind) < i;
  const mine = meals.map((m, i) => made.meals.find((x) => x.kind === m.kind)!.options.slice().sort(() => (again(m, i) ? -1 : 0)).map((o) => o.items.filter((i) => suits(foodOf(i.food)!, who.avoid, w))));
  const fit = fitDiet(mine, who.goals, roomOf(meals, who.avoid, w));
  return { meals: meals.map((m, i) => ({ ...m, options: withOwn(fit[i]!.filter((items) => items.length > 0).map((items) => ({ id: newKey(), items })), ownOptions(m)) })), changes: [], wishes: w };
}

// ---------- Enquanto a IA monta ----------

/** O que ela não come e pode passar pelo Leon, para ele recusar. Só os gostos: com alergia ninguém brinca. */
export type Refusal = { id: string; label: string; food: string; /** As refeições que levariam aquilo: cebola no almoço, leite no café. */ kinds: MealKind[] };
const MAIN: MealKind[] = ['almoco', 'jantar'];
const LIGHT: MealKind[] = ['cafe', 'lanche', 'pre_treino', 'pos_treino', 'ceia'];
/** As refeições em que esta comida costuma aparecer. */
export function mealsOf(f: Food): MealKind[] {
  if (f.has?.includes('ovo') || /^(tapioca|cuscuz-de-milho|suco-)/.test(f.id)) return [...LIGHT, ...MAIN];
  if (['pao', 'laticinio', 'fruta', 'castanha', 'suplemento'].includes(f.group) || /^(aveia|granola|cafe|cereal|leite|iogurte|presunto|mortadela|peito-de-peru)/.test(f.id)) return LIGHT;
  return f.group === 'doce' || f.group === 'bebida' || f.group === 'lanche' ? [...LIGHT, ...MAIN] : MAIN;
}
/** A foto de cada recusa de toque. */
export const NO_FOOD: Record<string, string> = { peixe: 'tilapia', figado: 'figado-bovino', cebola: 'cebola', leite: 'leite-integral', jilo: 'jilo', camarao: 'camarao' };
/** Outras comidas que ela escreveu que não come, pela palavra que usou. Só para o Leon recusar: quem entende o pedido de verdade é a IA. */
function written(text: string, avoid: Avoid): Refusal[] {
  const said = plain(text);
  if (/\b(menos|exceto|so nao|adoro|amo)\b/.test(said)) return [];
  return (text.match(/[\p{L}-]+(?=\s*(?:$|[,.;!/]|e\s|nem\s|ou\s))/giu) ?? []).flatMap((word): Refusal[] => {
    const one = plain(word);
    if (one.length < 4 || NOS.some((n) => n.word.test(one))) return [];
    const f = FOODS.filter((x) => plain(x.name).split(' ')[0]!.replace(/s$/, '') === one.replace(/s$/, '')).sort((a, b) => a.name.length - b.name.length)[0];
    return f && allowed(f, avoid) ? [{ id: f.id, label: word.toLowerCase(), food: f.id, kinds: mealsOf(f) }] : [];
  });
}
export const refusals = (w: Wishes, avoid: Avoid): Refusal[] => [
  ...NOS.filter((n) => w.no.includes(n.id)).map((n) => ({ id: n.id, label: lower(n.label), food: NO_FOOD[n.id]!, kinds: mealsOf(foodOf(NO_FOOD[n.id]!)!) })),
  ...written(w.said.no ?? '', avoid),
];
/** As comidas que passam enquanto a resposta não chega, por refeição: nada que ela não coma, nem o que acabou de citar no pedido. */
export function passing(diet: Diet, avoid: Avoid, w: Wishes, said = ''): string[][] {
  const text = plain(said);
  const named = (f: Food) => plain(f.name).split(/[^a-z]+/).some((x) => x.length > 3 && text.includes(x.replace(/s$/, '')));
  return diet.meals.map((m) => [...new Set(m.options.flatMap((o) => o.items.map((i) => i.food)))].filter((id) => {
    const f = foodOf(id);
    return f && suits(f, avoid, w) && !named(f);
  }));
}

/** O que o Leon diz em cada pergunta, antes e depois da resposta. */
export function leonLine(step: StepId, w: Wishes): string {
  if (!answered(w, step) || step === 'shrimp') return { likes: 'toca no que você gosta', no: 'pode falar, eu anoto', shrimp: 'peixe, não? então...', fruit: 'eu adoro manga!', sweet: 'guarda um pra mim', day: 'me conta', more: 'pode pedir!' }[step];
  if (step === 'likes') return w.likes.length > 2 ? 'que fome!' : 'boa!';
  if (step === 'no') return w.no.includes(ANYTHING) ? 'assim que eu gosto!' : 'deixa que eu como!';
  if (step === 'fruit') return w.fruit === 'nao' ? 'sem fruta, então' : 'fechado!';
  if (step === 'sweet') return w.sweet === 'nao' ? 'sobra mais pra mim' : 'boa escolha!';
  if (step === 'day') return w.cheap ? 'eu também!' : 'entendi!';
  return 'anotado!';
}

/** Por que a dieta não saiu. */
export const DIET_FAILS = {
  plano: 'A dieta pelo Leon faz parte dos planos Plus e PRO.',
  limite: 'Você já usou as dietas deste mês. Dia 1º tem mais.',
  'limite-mudar': 'Você já usou as mudanças deste mês. Ainda dá para trocar cada comida tocando nela.',
  'sem-rede': 'Não deu para enviar. Confira a internet.',
  longe: 'O Leon está fora do ar agora. Tente de novo mais tarde.',
  ocupada: 'O Leon demorou demais. Tente de novo em alguns minutos.',
  fora: 'Aqui eu só entendo de comida. Escreva de outro jeito?',
  ajuda: 'Isso é mais importante do que qualquer dieta, e você não precisa passar por isso sem ajuda. Em uma emergência, ligue 192 (SAMU). Para conversar com alguém agora, ligue 188 (CVV), de graça e a qualquer hora.',
  erro: 'Não consegui montar desta vez. Tente de novo.',
} as const;
export type DietFail = keyof typeof DIET_FAILS;
/** Os motivos do servidor que não dizem nada para a pessoa viram "demorou demais". */
export const failOf = (why: string, change: boolean): DietFail =>
  why === 'limite' && change ? 'limite-mudar' : Object.hasOwn(DIET_FAILS, why) ? (why as DietFail) : ['teto', 'cheia', 'sem-chave', 'recusada', 'sem-credito', 'fora-do-ar', 'modelo'].includes(why) ? 'ocupada' : 'erro';
