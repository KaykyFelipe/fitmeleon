/**
 * A conversa com o Leon: o que ele pergunta, o que vai para a IA e como a resposta vira a dieta da pessoa. Lógica pura, com testes em
 * talk.test.ts. O servidor confere a resposta antes (ponte/dieta.ts); aqui as alergias são conferidas de novo e as porções, acertadas.
 */
import { formatNumber } from '../lib/format.ts';
import { blankDiet, buildDiet, CHANGES, isKind, isTime, MAX_ITEMS, MAX_MEALS, MAX_OPTIONS, MEAL_KINDS, newKey, placed, sortMeals, type Change, type Diet, type Goals, type Meal, type MealKind, type Wishes } from './diet.ts';
import { fitDiet, type Picked } from './fit.ts';
import { allowed, foodOf, foodOfItem, OWN, snap, type Avoid, type Food, type Item, type Tag } from './foods.ts';

// ---------- As perguntas ----------

export type StepId = 'meals' | 'likes' | 'no' | 'shrimp' | 'fruit' | 'sweet' | 'day' | 'more';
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
  const steps: StepId[] = ['meals', 'likes', 'no'];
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
  if (step === 'meals' || w.said[step]?.trim()) return true;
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
const ABOUT: Record<StepId, string> = { meals: 'Sobre as refeições', likes: 'O que não pode faltar', no: 'O que não come', shrimp: 'Sobre camarão', fruit: 'Sobre fruta', sweet: 'Sobre chocolate', day: 'Sobre o dia', more: 'Pediu também' };
const ORDER: StepId[] = ['meals', 'likes', 'no', 'shrimp', 'fruit', 'sweet', 'day', 'more'];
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

/** O que o Leon diz enquanto monta: a última refeição que ficou pronta. */
export const progressOf = (parts: Part[]) => {
  const last = parts.at(-1);
  return last ? `${MEAL_KINDS[last.kind].name.toLowerCase()}: feito!` : 'deixa comigo...';
};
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

/** As refeições para a conversa: as que ela tem e as do cadastro, mesmo que tenha apagado alguma. É a primeira pergunta que decide. */
export function routineOf(meals: Meal[], kinds: MealKind[]): Meal[] {
  const base = blankDiet(kinds).meals;
  return meals.length ? base.filter((m) => !meals.some((x) => x.kind === m.kind)).reduce(placed, meals).slice(0, MAX_MEALS) : base;
}
/** Liga ou desliga uma refeição. A que volta traz o nome e a hora que tinha. */
export function toggled(meals: Meal[], kind: MealKind, before: Meal[]): Meal[] {
  const rest = meals.filter((m) => m.kind !== kind);
  if (rest.length < meals.length) return rest.length ? rest : meals;
  const had = before.filter((m) => m.kind === kind);
  return (had.length ? had : blankDiet([kind]).meals).reduce(placed, meals).slice(0, MAX_MEALS);
}

/** A dieta nova, nas mesmas refeições que ela já tinha. `null` se a resposta não serve. */
export function dietFrom(answer: Answer, w: Wishes, who: Eats, meals: Meal[]): Diet | null {
  const wishes: Wishes = { ...w, never: [...new Set([...w.never, ...answer.never])] };
  const found = meals.map((_, i) => answer.meals.find((m) => m.meal === `m${i + 1}`));
  if (found.some((m) => !m?.options.length)) return null;
  const fit = fitDiet(found.map((m) => m!.options.map((o) => o.filter((x) => suits(foodOf(x.food)!, who.avoid, wishes)))), who.goals);
  if (fit.some((options) => options.some((items) => items.length === 0))) return null;
  return { meals: sortMeals(meals.map((m, i) => ({ ...m, time: found[i]!.time || m.time, options: fit[i]!.map((items) => ({ id: newKey(), items })) }))), changes: [], wishes };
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
    return options.length ? [{ ...m, time: now.time || m.time, options }] : [m];
  });
  const fresh = answer.meals.filter((x) => isKind(x.meal)).flatMap((x): Meal[] => {
    const options = optionsOf(x.options);
    return options.length ? [{ id: newKey(), kind: x.kind, ...MEAL_KINDS[x.kind], ...(x.time && { time: x.time }), options }] : [];
  });
  const meals = fresh.reduce(placed, kept).slice(0, MAX_MEALS);
  return meals.length ? { meals, changes: [...new Set([...diet.changes, ...chips])], wishes } : null;
}

export type News = { meal: string; was: Item | null; now: Item };
/** O que muda, para ela ver antes de aceitar: a comida nova no lugar da antiga, ou a mesma em outra quantidade. */
export function newsOf(before: Diet, after: Diet): News[] {
  const seen = new Set<string>();
  return after.meals.flatMap((meal) => {
    const old = before.meals.find((m) => m.id === meal.id);
    return meal.options.flatMap((option, k) => {
      const had = old?.options[k]?.items ?? [];
      const same = (a: Item, b: Item) => a.food === b.food && a.name === b.name;
      const gone = had.filter((i) => !option.items.some((j) => same(i, j)));
      return option.items.flatMap((now): News[] => {
        const mine = had.find((i) => same(i, now));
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
    return meal.options.flatMap((option, k) => (old?.options[k]?.items ?? []).filter((i) => !option.items.some((j) => j.food === i.food && j.name === i.name) && !news.some((n) => n.meal === meal.name && n.was === i)).map((item) => ({ meal: meal.name, item })));
  }).filter((x, i, all) => all.findIndex((y) => y.meal === x.meal && y.item.food === x.item.food) === i);
}

/** Sem a IA, as refeições prontas do aplicativo, já sem o que ela recusou. */
export function readyDiet(w: Wishes, who: Eats, meals: Meal[]): Diet {
  const kinds = [...new Set(meals.map((m) => m.kind))];
  const made = buildDiet(kinds, who.goals, avoidWith(who.avoid, w), w.cheap ? ['barata'] : []);
  const mine = meals.map((m) => made.meals.find((x) => x.kind === m.kind)!.options.map((o) => o.items.filter((i) => suits(foodOf(i.food)!, who.avoid, w))));
  const fit = fitDiet(mine, who.goals);
  return { meals: meals.map((m, i) => ({ ...m, options: fit[i]!.filter((items) => items.length > 0).map((items) => ({ id: newKey(), items })) })), changes: [], wishes: w };
}

// ---------- O que foi atendido ----------

const WORDS: Record<string, RegExp> = {
  frango: /frango|peito-de-peru/, ovo: /^(ovo|clara|omelete|crepioca)/, arroz: /arroz/, feijao: /^feij/, macarrao: /macarrao|yakisoba/, 'batata-doce': /^batata-doce/, queijo: /queijo|mucarela|ricota|cottage|requeijao|parmesao|provolone/, cuscuz: /^cuscuz/,
  tapioca: /^tapioca/, lentilha: /^lentilha/, mandioca: /^mandioca/, grao: /^(grao-de-bico|homus)/, brocolis: /^brocolis/, abacate: /^abacate/, tofu: /^tofu/,
};
const isLiked = (id: string, f: Food) => (id === 'peixe' ? f.has?.includes('peixe') : id === 'carne' ? f.has?.includes('carne') : WORDS[id]?.test(f.id)) === true;
/** Um pedido dela. */
export type Ask = { text: string; /** Está mesmo na dieta? */ kept: (diet: Diet) => boolean };
/** O que ela pediu, em frases curtas, para o Leon ir marcando. Cada uma só ganha o certo se a dieta cumpre. */
export function promisesOf(w: Wishes, { goals }: Eats): Ask[] {
  const foodsOf = (d: Diet, kind?: MealKind) => d.meals.filter((m) => !kind || m.kind === kind).flatMap((m) => m.options.flatMap((o) => o.items.map(foodOfItem)));
  const likes = LIKES.filter((c) => w.likes.includes(c.id));
  const nos = NOS.filter((n) => w.no.includes(n.id));
  const all: (Ask | false)[] = [
    likes.length > 0 && { text: and(likes.slice(0, 4).map((c, i) => (i ? lower(c.label) : c.label))), kept: (d) => likes.slice(0, 4).every((c) => foodsOf(d).some((f) => isLiked(c.id, f))) },
    nos.length > 0 && { text: `Sem ${nos.map((n) => lower(n.label)).join(' nem ')}`, kept: (d) => foodsOf(d).every((f) => nos.every((n) => !n.foods?.includes(f.id) && !n.tags?.some((t) => f.has?.includes(t)))) },
    w.fruit === 'almoco' && { text: 'Fruta depois do almoço', kept: (d) => foodsOf(d, 'almoco').some(isFruit) },
    w.fruit === 'lanche' && { text: 'Fruta só no lanche', kept: (d) => !foodsOf(d, 'almoco').some(isFruit) && !foodsOf(d, 'jantar').some(isFruit) },
    w.fruit === 'nao' && { text: 'Sem fruta', kept: (d) => !foodsOf(d).some(isFruit) },
    (w.sweet === 'almoco' || w.sweet === 'jantar') && { text: `Chocolate depois ${w.sweet === 'almoco' ? 'do almoço' : 'da janta'}`, kept: (d) => foodsOf(d, w.sweet as MealKind).some((f) => f.group === 'doce') },
    w.cheap && { text: 'Sem gastar muito', kept: (d) => !foodsOf(d).some((f) => /^(salmao|file-mignon|picanha|camarao|whey|pistache|castanha-do-para|mirtilo|framboesa)/.test(f.id)) },
    goals !== null && { text: `${formatNumber(goals.kcal, 0)} kcal por dia`, kept: (d) => {
      const kcal = d.meals.reduce((sum, m) => sum + (m.options[0]?.items ?? []).reduce((s, i) => s + (foodOfItem(i).v[0] * i.grams) / 100, 0), 0);
      return Math.abs(kcal / goals.kcal - 1) <= 0.1;
    } },
  ];
  return all.filter((x): x is Ask => Boolean(x)).slice(0, 5);
}

/** O que o Leon diz em cada pergunta, antes e depois da resposta. */
export function leonLine(step: StepId, w: Wishes): string {
  if (step === 'meals') return 'bora montar!';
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
