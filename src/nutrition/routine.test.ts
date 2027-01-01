import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blankDiet, follow, isBlank } from './diet.ts';
import { MAX_ROUTINE, missingMeals, moved, namedMeal, routineFrom, toRoutine, USUAL_ROUTINE, type Planned } from './routine.ts';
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

test('a dieta acompanha a rotina, sem perder as comidas', () => {
  const diet = blankDiet(USUAL_ROUTINE);
  assert.equal(diet.meals.length, 5);
  assert.ok(diet.meals.every(isBlank));
  const jantar = USUAL_ROUTINE[4]!;
  const mine = { ...diet, meals: diet.meals.map((m) => (m.kind === 'jantar' ? { ...m, name: 'Janta', options: [{ id: 'o', items: [{ food: 'arroz-branco-cozido', grams: 100, unit: null }] }] } : m)) };
  const later = follow(mine, { from: jantar, to: { ...jantar, time: '21:00' } });
  // O nome que ela deu na dieta fica: só o horário mudou na rotina.
  assert.deepEqual([later.meals.at(-1)!.name, later.meals.at(-1)!.time, later.meals.at(-1)!.options[0]!.items.length], ['Janta', '21:00', 1]);
  assert.equal(follow(mine, { from: jantar, to: null }).meals.length, 4);
  const more = follow(mine, { from: null, to: { kind: 'ceia', name: 'Ceia', time: '22:00' } });
  assert.deepEqual([more.meals.at(-1)!.name, more.meals.length], ['Ceia', 6]);
  assert.equal(follow(more, { from: null, to: { kind: 'ceia', name: 'Ceia', time: '22:00' } }).meals.length, 6);
});

test('na conversa, a refeição apagada da dieta volta, e a que saiu da rotina não', () => {
  const without = blankDiet(USUAL_ROUTINE).meals.filter((m) => m.kind !== 'jantar').map((m) => (m.kind === 'almoco' ? { ...m, name: 'Marmita', time: '11:45' } : m));
  assert.deepEqual(routineOf(without, USUAL_ROUTINE).map((m) => `${m.time} ${m.name}`), ['07:00 Café da manhã', '10:00 Lanche da manhã', '11:45 Marmita', '16:00 Lanche da tarde', '20:00 Jantar']);
  assert.equal(routineOf(without, USUAL_ROUTINE.filter((m) => m.kind !== 'jantar')).length, 4);
  assert.equal(routineOf([], USUAL_ROUTINE).length, 5);
});
