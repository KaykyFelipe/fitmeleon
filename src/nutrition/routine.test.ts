import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blankDiet, follow, isBlank } from './diet.ts';
import { MAX_ROUTINE, missingMeals, moved, namedMeal, plannedOf, routineFrom, sameRoutine, toRoutine, USUAL_ROUTINE, type Planned } from './routine.ts';
import { routineOf } from './talk.ts';

const names = (list: { name: string }[]) => list.map((x) => x.name);

test('a rotina começa com as refeições comuns, e a lista mostra só o que falta', () => {
  assert.deepEqual(names(USUAL_ROUTINE), ['Café da manhã', 'Lanche da manhã', 'Almoço', 'Lanche da tarde', 'Jantar']);
  assert.deepEqual(names(missingMeals(USUAL_ROUTINE)), ['Pré-treino', 'Pós-treino', 'Ceia']);
  // O "Lanche" de quem já usava o app é o da tarde.
  assert.ok(names(missingMeals(routineFrom(['lanche']))).includes('Lanche da manhã'));
  assert.ok(!names(missingMeals(routineFrom(['lanche']))).includes('Lanche da tarde'));
});

test('o que vem do banco é conferido, e o cadastro antigo ganha horários', () => {
  assert.deepEqual(toRoutine([{ kind: 'jantar', name: ' Janta ', time: '21:15' }, { kind: 'x', name: 'a', time: '10:00' }, { kind: 'cafe', name: 'Café', time: '7h' }, null], ['almoco']), [{ kind: 'jantar', name: 'Janta', time: '21:15' }]);
  assert.deepEqual(toRoutine(undefined, ['jantar', 'almoco', 'almoco', 'nada']).map((x) => x.time), ['12:30', '20:00']);
  assert.equal(toRoutine(undefined, undefined).length, 3);
});

test('editar, excluir e adicionar: fica em ordem, sobra pelo menos uma e há um limite', () => {
  const [cafe] = USUAL_ROUTINE;
  const jantar = USUAL_ROUTINE[4]!;
  assert.deepEqual(names(moved(USUAL_ROUTINE, { from: jantar, to: { ...jantar, time: '11:00' } })), ['Café da manhã', 'Lanche da manhã', 'Jantar', 'Almoço', 'Lanche da tarde']);
  assert.equal(moved(USUAL_ROUTINE, { from: jantar, to: null }).length, 4);
  assert.deepEqual(moved([cafe!], { from: cafe!, to: null }), [cafe]);
  const full: Planned[] = Array.from({ length: MAX_ROUTINE }, () => cafe!);
  assert.equal(moved(full, { from: null, to: jantar }), full);
  assert.deepEqual(namedMeal(' Marmita ', '13:00'), { kind: 'almoco', name: 'Marmita', time: '13:00' });
  assert.equal(namedMeal('Vitamina', '10:00').kind, 'lanche');
});

test('mudar a rotina muda a dieta, sem perder as comidas', () => {
  const diet = blankDiet(USUAL_ROUTINE);
  assert.equal(diet.meals.length, 5);
  assert.ok(diet.meals.every(isBlank));
  const jantar = USUAL_ROUTINE[4]!;
  const mine = { ...diet, meals: diet.meals.map((m) => (m.kind === 'jantar' ? { ...m, name: 'Janta', options: [{ id: 'o', items: [{ food: 'arroz-branco-cozido', grams: 100, unit: null }] }] } : m)) };
  const later = follow(mine, { from: jantar, to: { ...jantar, time: '21:00' } });
  assert.deepEqual([later.meals.at(-1)!.name, later.meals.at(-1)!.time, later.meals.at(-1)!.options[0]!.items.length], ['Janta', '21:00', 1]);
  assert.equal(follow(mine, { from: jantar, to: null }).meals.length, 4);
  const more = follow(mine, { from: null, to: { kind: 'ceia', name: 'Ceia', time: '22:00' } });
  assert.deepEqual([more.meals.at(-1)!.name, more.meals.length], ['Ceia', 6]);
  assert.equal(follow(more, { from: null, to: { kind: 'ceia', name: 'Ceia', time: '22:00' } }).meals.length, 6);
});

test('pôr na rotina uma refeição que a dieta já tem muda a hora dela, sem repetir', () => {
  const food = [{ id: 'o', items: [{ food: 'arroz-branco-cozido', grams: 100, unit: null }] }];
  const diet = { ...blankDiet(USUAL_ROUTINE), meals: [...blankDiet(USUAL_ROUTINE).meals, { id: 'c', kind: 'ceia' as const, name: 'Ceia', time: '23:00', options: food }] };
  const ceia = follow(diet, { from: null, to: { kind: 'ceia', name: 'Ceia', time: '21:45' } }).meals.filter((m) => m.kind === 'ceia');
  assert.deepEqual(ceia, [{ id: 'c', kind: 'ceia', name: 'Ceia', time: '21:45', options: food }]);
});

test('com dois nomes iguais, muda a que foi tocada', () => {
  const [a, b] = blankDiet([{ kind: 'lanche', name: 'Lanche', time: '15:00' }, { kind: 'lanche', name: 'Lanche', time: '17:00' }]).meals;
  const next = follow({ meals: [a!, b!], changes: [] }, { from: b!, to: { ...b!, time: '18:00' } });
  assert.deepEqual(next.meals.map((m) => [m.id, m.time]), [[a!.id, '15:00'], [b!.id, '18:00']]);
});

test('a cópia da rotina sai das refeições da dieta e, lida de volta, é a mesma', () => {
  const meals = [...blankDiet(USUAL_ROUTINE).meals, { id: 'x', kind: 'ceia' as const, name: `${'Ceia reforçada depois do treino'} `, time: '06:00', options: [] }];
  const copy = plannedOf(meals);
  assert.deepEqual(copy[0], { kind: 'ceia', name: 'Ceia reforçada depois do', time: '06:00' });
  assert.ok(sameRoutine(copy, toRoutine(copy, [])));
  assert.ok(!sameRoutine(copy, USUAL_ROUTINE));
});

test('a conversa parte das refeições da dieta e, sem nenhuma, da última rotina', () => {
  const without = blankDiet(USUAL_ROUTINE).meals.filter((m) => m.kind !== 'jantar');
  assert.equal(routineOf(without, USUAL_ROUTINE), without);
  assert.equal(routineOf([], USUAL_ROUTINE).length, 5);
});
