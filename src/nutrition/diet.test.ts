import assert from 'node:assert/strict';
import { test } from 'node:test';

import { anotherOption, blankDiet, blankOption, buildDiet, CHANGES, difference, eatenSum, EMPTY_DAY, isTicked, logOf, placed, tick, inMeal, isBlank, isTime, leonSays, nextMeal, optionText, overBy, rebalanced, rebuild, sortMeals, without, type Change, type Day, type Diet, type Meal, type MealKind } from './diet.ts';
import { routineFrom } from './routine.ts';
import { allowed, avoidOf, foodOf, OWN, sumOf, type Item } from './foods.ts';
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

test('as refeições ficam pela hora, e a próxima é a primeira que falta', () => {
  const { meals } = buildDiet(['jantar', 'cafe', 'lanche', 'almoco'], null, NONE);
  assert.deepEqual(meals.map((m) => m.kind), ['cafe', 'almoco', 'lanche', 'jantar']);
  const [cafe, almoco, lanche, jantar] = meals as [Meal, Meal, Meal, Meal];
  assert.equal(nextMeal(meals, EMPTY_DAY, null), cafe);
  const day: Day = { water: 0, eaten: { [cafe.id]: { name: cafe.name, items: [], v: [300, 10, 40, 8, 3], at: 1 }, foto: { name: 'Prato', items: [], v: [500, 30, 50, 12, 4], at: 2 } } };
  assert.equal(nextMeal(meals, day, null), almoco);
  // Hoje, abre a do horário mais perto, mesmo que uma tenha sido pulada.
  const at = (h: number, m = 0) => new Date(2027, 0, 1, h, m);
  assert.equal(nextMeal(meals, EMPTY_DAY, at(0, 4)), cafe);
  assert.equal(nextMeal(meals, EMPTY_DAY, at(9, 30)), cafe);
  assert.equal(nextMeal(meals, EMPTY_DAY, at(10)), almoco);
  assert.equal(nextMeal(meals, EMPTY_DAY, at(15, 30)), lanche);
  assert.equal(nextMeal(meals, day, at(7)), almoco);
  assert.equal(nextMeal([cafe], day, at(7)), undefined);
  assert.deepEqual(eatenSum(day), [800, 40, 90, 20, 7]);
  // Quem tinha arrumado a pilha à mão volta à ordem do relógio.
  assert.deepEqual(sortMeals([lanche, jantar, cafe, almoco]), meals);
  assert.deepEqual(placed(meals, { ...cafe, id: 'nova', time: '13:00' }).map((m) => m.id), [cafe.id, almoco.id, 'nova', lanche.id, jantar.id]);
  assert.deepEqual(placed(meals, { ...cafe, time: '23:00' }).map((m) => m.id), [almoco.id, lanche.id, jantar.id, cafe.id]);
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

test('o Leon fala pela hora de agora e pelos horários da pessoa', () => {
  const goals = dailyNeeds(PERSON);
  const { meals } = buildDiet(['cafe', 'almoco', 'jantar'], goals, NONE);
  const at = (h: number, m = 0) => new Date(2027, 0, 1, h, m);
  const ate = (...ids: number[]): Day => ({ water: 3000, eaten: Object.fromEntries(ids.map((i) => [meals[i]!.id, { name: '', items: [], v: [700, 60, 60, 20, 8], at: i }])) });
  const says = (day: Day, h: number, m = 0, list = meals) => leonSays(list, day, goals, 2800, at(h, m));
  // De madrugada ninguém toma café.
  assert.equal(says(EMPTY_DAY, 0, 4), 'boa noite! café da manhã às 07:00');
  assert.equal(says(EMPTY_DAY, 5, 30), 'bom dia! café da manhã às 07:00');
  assert.equal(says(EMPTY_DAY, 6, 30), 'bom dia! bora tomar café?');
  assert.equal(says(EMPTY_DAY, 8, 30), 'bom dia! bora tomar café?');
  assert.equal(says(EMPTY_DAY, 8, 31), 'e o café da manhã, comeu?');
  assert.equal(says(EMPTY_DAY, 11), 'bom dia! almoço às 12:30');
  assert.equal(says(ate(0), 11), 'próximo: almoço às 12:30');
  assert.equal(says(ate(0), 12, 10), 'tá na hora: almoço');
  assert.equal(says(ate(0), 15), 'e o almoço, comeu?');
  assert.equal(says({ ...ate(0), water: 200 }, 19), 'e a água, hein?');
  assert.equal(says(ate(0, 1), 23), 'e o jantar, comeu?');
  assert.equal(says(ate(0, 1, 2), 21), 'fechou o dia!');
  // Passou da meta: isso vem antes de tudo, hoje e nos outros dias. Uma folga pequena não conta.
  const big = (kcal: number): Day => ({ water: 0, eaten: { x: { name: '', items: [], v: [kcal, 60, 60, 20, 8], at: 1 } } });
  const meta = { kcal: 2400, proteinG: 130, carbsG: 300, fatG: 70 };
  assert.equal(leonSays(meals, big(2600), meta, 2800, at(13)), 'passou 200 kcal da meta');
  assert.equal(leonSays(meals, big(2600), meta, 2800, null), 'passou 200 kcal da meta');
  assert.equal(leonSays(meals, big(3650), meta, 2800, at(13)), 'passou 1.250 kcal da meta');
  assert.equal(overBy(big(2460), meta), 0);
  assert.equal(overBy(big(9000), null), 0);
  assert.equal(leonSays(meals, EMPTY_DAY, goals, 2800, null), 'nada anotado nesse dia');
  // Valem o nome e a hora que a pessoa deu.
  const own = [meals[2]!, { ...meals[1]!, name: 'Marmita', time: '11:00' }, { ...meals[0]!, time: '05:00' }];
  assert.equal(says(EMPTY_DAY, 4, 40, own), 'bom dia! bora tomar café?');
  assert.equal(says({ water: 3000, eaten: { [meals[0]!.id]: ate(0).eaten[meals[0]!.id]! } }, 9, 0, own), 'próximo: marmita às 11:00');
  assert.equal(says({ water: 3000, eaten: { [meals[0]!.id]: ate(0).eaten[meals[0]!.id]! } }, 14, 0, own), 'e Marmita, comeu?');
});

test('sem plano, as refeições do cadastro vêm em branco e nada é escolhido pela pessoa', () => {
  const diet = blankDiet(routineFrom(['jantar', 'cafe', 'cafe']));
  assert.deepEqual(diet.meals.map((m) => [m.kind, m.options.length, m.options[0]!.items.length]), [['cafe', 1, 0], ['jantar', 1, 0]]);
  assert.ok(diet.meals.every(isBlank));
  // Assinou depois: o Leon se oferece para montar, e a dieta entra nas mesmas refeições.
  assert.equal(leonSays(diet.meals, EMPTY_DAY, null, null, new Date(2027, 0, 1, 9)), 'quer que eu monte?');
  const made = rebuild(diet, ['cafe', 'jantar'], null, new Set(), []);
  assert.deepEqual(made.meals.map((m) => m.id), diet.meals.map((m) => m.id));
  assert.ok(made.meals.every((m) => !isBlank(m)));
});

test('uma refeição a mais: as porções das outras abrem espaço, e o dia fecha na meta', () => {
  const goals = { kcal: 2400, proteinG: 140, carbsG: 290, fatG: 72 };
  const diet = buildDiet(['cafe', 'almoco', 'lanche', 'jantar'], goals, NONE);
  const ceia = buildDiet(['cafe', 'almoco', 'lanche', 'jantar', 'ceia'], goals, NONE).meals.find((m) => m.kind === 'ceia')!;
  const own: Item = { food: OWN, name: 'Bolo da vó', v: [300, 5, 50, 9, 1], grams: 60, unit: null };
  const more: Diet = { ...diet, meals: placed(diet.meals, { ...ceia, options: ceia.options.slice(0, 1) }) };
  more.meals[0] = { ...more.meals[0]!, options: more.meals[0]!.options.map((o, k) => (k ? o : { ...o, items: [...o.items, own] })) };
  more.meals[1] = { ...more.meals[1]!, options: [...more.meals[1]!.options, blankOption()] };
  const day = (d: Diet, k: number) => sumOf(d.meals.flatMap((m) => (m.options.filter((o) => o.items.length)[k] ?? m.options[0]!).items));
  const after = rebalanced(more, goals);
  for (const k of [0, 1]) {
    assert.ok(day(more, k)[0] > goals.kcal * 1.05, `antes: ${day(more, k)[0]}`);
    [goals.kcal, goals.proteinG, goals.carbsG, goals.fatG].forEach((n, i) => assert.ok(Math.abs(day(after, k)[i]! / n - 1) < 0.08, `opção ${k + 1}, número ${i}: ${day(after, k)[i]} de ${n}`));
  }
  // As comidas, a ordem e as opções são as mesmas; o que ela cadastrou não muda de tamanho.
  const shape = (d: Diet) => d.meals.map((m) => [m.id, m.name, m.time, m.options.map((o) => [o.id, o.items.map((i) => i.food)])]);
  assert.deepEqual(shape(after), shape(more));
  assert.deepEqual(after.meals[0]!.options[0]!.items.at(-1), own);
});

test('uma refeição a menos: as outras ocupam o lugar dela, e o dia volta à meta', () => {
  const goals = { kcal: 2400, proteinG: 140, carbsG: 290, fatG: 72 };
  const diet = buildDiet(['cafe', 'almoco', 'lanche', 'jantar', 'ceia'], goals, NONE);
  const less = without(diet, diet.meals.at(-1)!);
  const day = (d: Diet, k: number) => sumOf(d.meals.flatMap((m) => m.options[k]!.items))[0];
  assert.equal(less.meals.length, 4);
  for (const k of [0, 1]) {
    assert.ok(day(less, k) < goals.kcal * 0.95, `antes: ${day(less, k)}`);
    assert.ok(Math.abs(day(rebalanced(less, goals), k) / goals.kcal - 1) < 0.08, `depois: ${day(rebalanced(less, goals), k)}`);
  }
});

test('reorganizar usa os números da marca escolhida', () => {
  const goals = { kcal: 700, proteinG: 45, carbsG: 80, fatG: 20 };
  const meal: Meal = { id: 'm', kind: 'almoco', name: 'Almoço', time: '12:30', options: [{ id: 'o', items: [{ food: 'arroz-branco', grams: 300, unit: null }, { food: 'frango-grelhado', grams: 250, unit: null, brand: 'Marca', v: [250, 20, 0, 18, 0] }] }] };
  const items = rebalanced({ meals: [meal], changes: [] }, goals).meals[0]!.options[0]!.items;
  assert.equal(items[1]!.brand, 'Marca');
  assert.ok(Math.abs(sumOf(items)[0] / goals.kcal - 1) < 0.08, `${sumOf(items)[0]}`);
});
