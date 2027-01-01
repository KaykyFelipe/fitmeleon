import assert from 'node:assert/strict';
import { test } from 'node:test';

import { missingKinds, namedMeal, timeFor, anotherOption, blankDiet, buildDiet, CHANGES, difference, arranged, eatenSum, EMPTY_DAY, isTicked, logOf, placed, tick, inMeal, isBlank, isTime, leonSays, optionText, pileOf, rebuild, type Change, type Day, type MealKind } from './diet.ts';
import { allowed, avoidOf, foodOf, sumOf } from './foods.ts';
import { dailyNeeds, type Person } from './needs.ts';

const PERSON: Person = {
  sex: 'masculino', age: 26, heightCm: 176, weightKg: 78, goal: 'recomposicao', targetKg: null, paceKg: null, modalities: ['gym'], trainingDays: 4, minutes: 60, activity: 'misto', dietStyle: 'flexivel',
};
const PEOPLE: [string, Person, MealKind[]][] = [
  ['homem', PERSON, ['cafe', 'lanche', 'almoco', 'jantar']],
  ['mulher', { ...PERSON, sex: 'feminino', weightKg: 58, heightCm: 162, goal: 'perder', targetKg: 54, paceKg: 0.4 }, ['cafe', 'lanche', 'almoco', 'jantar', 'ceia']],
  ['três refeições', { ...PERSON, weightKg: 95 }, ['cafe', 'almoco', 'jantar']],
  ['todas', { ...PERSON, weightKg: 88, goal: 'ganhar', targetKg: 92, paceKg: 0.3 }, ['cafe', 'lanche', 'pre_treino', 'almoco', 'pos_treino', 'jantar', 'ceia']],
];
const NONE = new Set<never>();

test('um dia de opções prontas chega perto dos números da pessoa', () => {
  for (const [who, person, kinds] of PEOPLE)
    for (const style of ['flexivel', 'vegetariana', 'vegana', 'pescetariana']) {
      const goals = dailyNeeds(person);
      const { meals } = buildDiet(kinds, goals, avoidOf(style, [], []));
      for (const k of [0, 1]) {
        const [kcal, protein] = sumOf(meals.flatMap((m) => m.options[k]!.items));
        assert.ok(Math.abs(kcal / goals.kcal - 1) <= 0.12, `${who}, ${style}, opção ${k + 1}: ${Math.round(kcal)} de ${goals.kcal} kcal`);
        assert.ok(protein / goals.proteinG >= 0.8, `${who}, ${style}, opção ${k + 1}: ${Math.round(protein)} de ${goals.proteinG} g de proteína`);
      }
    }
});

test('nenhuma sugestão traz o que a pessoa não pode comer, nem com o pedido de mudança', () => {
  const kinds: MealKind[] = ['cafe', 'lanche', 'pre_treino', 'almoco', 'pos_treino', 'jantar', 'ceia'];
  const cases = [avoidOf('vegana', [], []), avoidOf('flexivel', ['gluten', 'laticinios', 'ovos'], ['castanhas', 'amendoim']), avoidOf('vegana', ['soja', 'gluten'], ['castanhas', 'amendoim']), avoidOf('pescetariana', ['peixe'], ['frutos_do_mar', 'lactose'])];
  for (const avoid of cases)
    for (const change of [null, ...CHANGES.map((c) => c.id)]) {
      const { meals } = buildDiet(kinds, dailyNeeds(PERSON), avoid, change ? [change] : []);
      for (const meal of meals)
        for (const option of meal.options) {
          assert.ok(option.items.length >= 1, meal.name);
          for (const i of option.items) assert.ok(allowed(foodOf(i.food)!, avoid), `${meal.name}: ${i.food}`);
        }
    }
});

test('cada pedido muda mesmo a dieta', () => {
  const kinds: MealKind[] = ['cafe', 'lanche', 'almoco', 'jantar'];
  const goals = dailyNeeds(PERSON);
  const of = (...changes: Change[]) => buildDiet(kinds, goals, NONE, changes).meals;
  const foods = (meals: ReturnType<typeof of>) => meals.flatMap((m) => m.options.flatMap((o) => o.items.map((i) => i.food)));
  assert.ok(foods(of()).some((f) => f.startsWith('frango')));
  assert.ok(!foods(of('sem_frango')).some((f) => f.startsWith('frango')));
  assert.ok(!foods(of('sem_leite')).some((f) => foodOf(f)!.has?.includes('leite')));
  assert.ok(!foods(of('barata')).includes('patinho'));
  assert.equal(of('menos').length, 3);
  assert.equal(buildDiet(['cafe', 'jantar'], goals, NONE, ['menos']).meals.length, 2);
  const share = (meals: ReturnType<typeof of>) => sumOf(meals.find((m) => m.kind === 'jantar')!.options[0]!.items)[0] / sumOf(meals.flatMap((m) => m.options[0]!.items))[0];
  assert.ok(share(of('noite')) > share(of()));
  assert.notDeepEqual(foods(of('outras')), foods(of()));
});

test('sem os números do corpo, as opções vêm na porção comum', () => {
  const { meals } = buildDiet(['almoco'], null, NONE);
  assert.equal(meals[0]!.options.length, 2);
  assert.equal(meals[0]!.options[0]!.items[0]!.unit, 0);
});

test('adicionar opção traz outra comida, e um dia acaba', () => {
  const [meal] = buildDiet(['almoco'], dailyNeeds(PERSON), NONE).meals;
  const third = anotherOption(meal!, NONE, []);
  assert.ok(third);
  assert.ok(!meal!.options.some((o) => optionText(o.items) === optionText(third.items)));
  let last = meal!;
  for (let i = 0; i < 20; i++) {
    const more = anotherOption(last, NONE, []);
    if (!more) return;
    last = { ...last, options: [...last.options, more] };
  }
  assert.fail('nunca acaba');
});

test('a próxima refeição fica na frente, e a que já foi vai para trás', () => {
  const { meals } = buildDiet(['jantar', 'cafe', 'lanche', 'almoco'], null, NONE);
  assert.deepEqual(meals.map((m) => m.kind), ['cafe', 'almoco', 'lanche', 'jantar']);
  assert.equal(pileOf(meals, EMPTY_DAY).at(-1)!.kind, 'cafe');
  const cafe = meals[0]!;
  const day: Day = { water: 0, eaten: { [cafe.id]: { name: cafe.name, items: [], v: [300, 10, 40, 8, 3], at: 1 }, foto: { name: 'Prato', items: [], v: [500, 30, 50, 12, 4], at: 2 } } };
  assert.deepEqual(pileOf(meals, day).map((m) => m.kind), ['cafe', 'jantar', 'lanche', 'almoco']);
  assert.deepEqual(eatenSum(day), [800, 40, 90, 20, 7]);
});

test('a pessoa ordena a pilha, e a ordem dela vale mais que o horário', () => {
  const { meals } = buildDiet(['cafe', 'almoco', 'lanche', 'jantar'], null, NONE);
  const [cafe, almoco, lanche, jantar] = meals.map((m) => m.id) as [string, string, string, string];
  const ate = (...ids: string[]): Day => ({ water: 0, eaten: Object.fromEntries(ids.map((id, at) => [id, { name: '', items: [], v: [1, 0, 0, 0, 0] as const, at }])) }) as unknown as Day;
  const ids = (x: typeof meals) => x.map((m) => m.id);
  assert.deepEqual(ids(arranged(meals, EMPTY_DAY, [jantar, cafe, almoco, lanche])), [lanche, almoco, cafe, jantar]);
  // Sem mexer em nada, nada muda, nem com refeições já comidas.
  assert.deepEqual(ids(arranged(meals, ate(cafe), ids(pileOf(meals, ate(cafe))))), ids(meals));
  // A já comida guarda o lugar dela; as outras se arrumam em volta.
  assert.deepEqual(ids(arranged(meals, ate(cafe), [cafe, lanche, jantar, almoco])), [cafe, almoco, jantar, lanche]);
  // Uma refeição apagada em outro aparelho no meio do gesto: fica como estava.
  assert.deepEqual(arranged(meals, EMPTY_DAY, [cafe, almoco]), meals);
  const mine = arranged(meals, EMPTY_DAY, [jantar, cafe, almoco, lanche]);
  assert.equal(pileOf(mine, EMPTY_DAY).at(-1)!.id, lanche);
  assert.deepEqual(ids(rebuild({ meals: mine, changes: [] }, ['cafe'], null, NONE, ['barata']).meals), ids(mine));
  assert.deepEqual(placed(meals, { ...meals[0]!, id: 'nova', time: '13:00' }).map((m) => m.id), [cafe, almoco, 'nova', lanche, jantar]);
  assert.deepEqual(ids(placed(meals, { ...meals[0]!, time: '23:00' })), [almoco, lanche, jantar, cafe]);
});

test('dá para anotar só alguns alimentos da opção', () => {
  const [rice, beans, egg] = [{ food: 'arroz-branco', grams: 100, unit: null }, { food: 'feijao-carioca', grams: 80, unit: null }, { food: 'ovo-cozido', grams: 50, unit: 0 }];
  const option = [rice!, beans!, egg!, egg!];
  const one = tick([], option, rice!);
  assert.deepEqual(one, [rice]);
  assert.ok(isTicked(one, rice!) && !isTicked(one, beans!));
  assert.deepEqual(tick(one, option, rice!), []);
  // O mesmo alimento duas vezes na opção: as duas porções entram e saem juntas.
  assert.deepEqual(tick(one, option, egg!), [rice, egg, egg]);
  // Mudou a quantidade depois de comer: marcar de novo troca, e não soma.
  const more = { ...rice!, grams: 150 };
  assert.deepEqual(tick(one, [more, beans!], more), [more]);
});

test('o que comeu aparece por refeição, com o que foi fora dela no fim', () => {
  const { meals } = buildDiet(['cafe', 'almoco'], null, NONE);
  const rice = { food: 'arroz-branco', grams: 100, unit: null };
  const eaten = (name: string, items: (typeof rice)[], at: number) => ({ name, items, v: [items.length * 10, 0, 0, 0, 0] as [number, number, number, number, number], at });
  const day: Day = { water: 0, eaten: { solto: eaten('Arroz branco', [rice], 1), outro: eaten('Arroz branco', [rice], 4), foto: eaten('Foto do prato', [rice, rice], 3), [meals[1]!.id]: eaten('Almoço', [rice, rice, rice], 2) } };
  const log = logOf(meals, day);
  assert.deepEqual(log.map((g) => [g.name, g.kcal, g.foods.length]), [['Almoço', 30, 3], ['Foto do prato', 20, 2], ['Fora das refeições', 20, 2]]);
  assert.deepEqual(log[2]!.foods.map((f) => [f.entry, f.at]), [['solto', 0], ['outro', 0]]);
  assert.deepEqual(logOf(meals, EMPTY_DAY), []);
});

test('o texto da opção junta os alimentos principais', () => {
  assert.equal(optionText([{ food: 'arroz-branco', grams: 100, unit: null }, { food: 'feijao-carioca', grams: 100, unit: null }, { food: 'azeite', grams: 8, unit: null }]), 'Arroz branco e feijão-carioca');
  assert.equal(optionText([]), 'Sem alimentos');
});

test('a comparação mostra só o que muda', () => {
  const goals = dailyNeeds(PERSON);
  const before = buildDiet(['almoco', 'jantar'], goals, NONE);
  assert.deepEqual(difference(before, buildDiet(['almoco', 'jantar'], goals, NONE)), []);
  const [first] = difference(before, buildDiet(['almoco', 'jantar'], goals, NONE, ['sem_frango']));
  assert.equal(first!.was!.food, 'frango-grelhado');
});

test('a hora da refeição é uma hora de verdade', () => {
  assert.ok(isTime('07:30') && isTime('23:59'));
  assert.ok(!isTime('24:00') && !isTime('7:30') && !isTime(null));
});

test('mudar a dieta guarda o nome, o horário e o lugar no diário de cada refeição', () => {
  const goals = dailyNeeds(PERSON);
  const kinds: MealKind[] = ['cafe', 'lanche', 'almoco', 'jantar'];
  const before = buildDiet(kinds, goals, NONE);
  before.meals[1] = { ...before.meals[1]!, name: 'Marmita', time: '11:30' };
  const after = rebuild(before, kinds, goals, NONE, ['sem_frango']);
  assert.deepEqual(after.meals.map((m) => [m.id, m.name, m.time]), before.meals.map((m) => [m.id, m.name, m.time]));
  const less = rebuild(before, kinds, goals, NONE, ['menos']);
  assert.equal(less.meals.length, 3);
  assert.equal(rebuild(less, kinds, goals, NONE, ['menos', 'barata']).meals.length, 3);
  assert.equal(rebuild(less, kinds, goals, NONE, []).meals.length, 4);
  assert.equal(inMeal(before.meals[1]!), 'em Marmita');
  assert.equal(inMeal(before.meals[0]!), 'no café da manhã');
});

test('o Leon fala do que falta no dia, em poucas palavras', () => {
  const goals = dailyNeeds(PERSON);
  const { meals } = buildDiet(['cafe', 'almoco', 'jantar'], goals, NONE);
  const ate = (...ids: number[]): Day => ({ water: 3000, eaten: Object.fromEntries(ids.map((i) => [meals[i]!.id, { name: '', items: [], v: [700, 60, 60, 20, 8], at: i }])) });
  assert.equal(leonSays(meals, EMPTY_DAY, goals, 2800, 7, true), 'bom dia! bora tomar café?');
  assert.equal(leonSays(meals, ate(0), goals, 2800, 11, true), 'boa! próximo: almoço');
  assert.equal(leonSays(meals, { ...ate(0), water: 200 }, goals, 2800, 19, true), 'e a água, hein?');
  assert.equal(leonSays(meals, ate(0, 1), goals, 2800, 19, true), 'só falta: jantar');
  assert.equal(leonSays(meals, ate(0, 1, 2), goals, 2800, 21, true), 'fechou o dia!');
  assert.equal(leonSays(meals, EMPTY_DAY, goals, 2800, 21, false), 'nada anotado nesse dia');
});

test('sem plano, as refeições do cadastro vêm em branco e nada é escolhido pela pessoa', () => {
  const diet = blankDiet(['jantar', 'cafe', 'cafe']);
  assert.deepEqual(diet.meals.map((m) => [m.kind, m.options.length, m.options[0]!.items.length]), [['cafe', 1, 0], ['jantar', 1, 0]]);
  assert.ok(diet.meals.every(isBlank));
  assert.equal(blankDiet([]).meals.length, 3);
  // Assinou depois: o Leon se oferece para montar, e a dieta entra nas mesmas refeições.
  assert.equal(leonSays(diet.meals, EMPTY_DAY, null, null, 9, true), 'quer que eu monte?');
  const made = rebuild(diet, ['cafe', 'jantar'], null, new Set(), []);
  assert.deepEqual(made.meals.map((m) => m.id), diet.meals.map((m) => m.id));
  assert.ok(made.meals.every((m) => !isBlank(m)));
});

test('refeição nova: só o que falta, sem nome para escrever, a não ser em "Outra"', () => {
  const { meals } = blankDiet(['cafe', 'almoco', 'lanche']);
  assert.deepEqual(missingKinds(meals), ['lanche', 'pre_treino', 'pos_treino', 'jantar', 'ceia', 'outra']);
  assert.deepEqual(namedMeal('jantar', 'sobrou do campo', '20:00', meals), { kind: 'jantar', name: 'Jantar' });
  assert.equal(timeFor('lanche', meals), '10:00');
  assert.equal(namedMeal('lanche', '', '10:00', meals).name, 'Lanche da manhã');
  assert.equal(namedMeal('lanche', '', '16:00', []).name, 'Lanche');
  assert.deepEqual(namedMeal('outra', ' Marmita ', '13:00', meals), { kind: 'almoco', name: 'Marmita' });
});
