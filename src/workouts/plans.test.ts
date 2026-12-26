/// <reference types="node" />
// Testes das fichas. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { comboText } from './describe.ts';
import { formProblem, toActivity } from './form.ts';
import { addDrop, addItems, addRow, joinBlocks, markAll, moveBlock, removeItem, removeRow, replaceItem, sessionActivity, skipItem, splitItem, start, toggleRow, type LiveSession } from './live.ts';
import {
  changeExercise, daysAgo, dropText, dropWhere, exercisesFrom, exerciseText, freeLetter, hasChanges, joinBlocksIn, moveBlockTo, newPlanExercise, ofSport, planChanges, planForm, planMeta, planSession,
  removeExercise, reordered, rotation, setDrops, setTotal, stepMeters, suggestedName, swapExercise, together, updatedExercises, type Plan,
} from './plans.ts';

const NOW = new Date(2026, 11, 22, 19);
const done = (day: number, planId: string | null, ...sets: [string, number, number][]): Activity => ({
  id: `a${day}`, modality: 'gym', title: 'Treino', startAt: new Date(2026, 11, day, 23), durationS: 3600, calories: null, run: null, wod: null, moves: [], planId,
  sets: sets.map(([exercise, reps, weightKg]) => ({ exercise, reps, weightKg, record: false })),
});
const plan = (letter: string, ...names: string[]): Plan => ({
  id: `id${letter}`, modality: 'gym', letter, name: `Treino ${letter}`, exercises: names.map((n) => newPlanExercise(n)), format: null, rounds: null,
});
const [A, B, C] = [plan('A', 'Supino reto'), plan('B', 'Stiff'), plan('C', 'Remada baixa')];
const letters = (list: Plan[]) => list.map((p) => p.letter).join('');

test('a próxima é a que vem depois da última feita, e volta para a primeira', () => {
  assert.equal(letters(rotation([C, A, B], [])), 'ABC');
  assert.equal(letters(rotation([C, A, B], [done(20, 'idA')])), 'BCA');
  assert.equal(letters(rotation([A, B, C], [done(21, 'idC'), done(20, 'idA')])), 'ABC');
  assert.equal(letters(rotation([], [done(20, 'idA')])), '');
});

test('treino sem ficha ou de ficha apagada não muda a vez', () => {
  assert.equal(letters(rotation([A, B, C], [done(22, null), done(21, 'apagada'), done(20, 'idB')])), 'CAB');
});

test('arrumar a pilha escolhe a próxima da vez, e o rodízio segue dali', () => {
  const list = reordered([C, A, B], new Date(2026, 11, 21).getTime());
  const ids = (plans: Plan[]) => plans.map((p) => p.id.slice(2)).join('');
  assert.equal(ids(rotation(list, [done(20, 'idC')])), 'CAB');
  assert.equal(ids(rotation(list, [done(21, 'idC'), done(20, 'idB')])), 'ABC');
  assert.equal(letters(list), 'ABC');
});

test('letra livre: ocupa o buraco e acaba na G', () => {
  assert.equal(freeLetter([]), 'A');
  assert.equal(freeLetter([B, C]), 'A');
  assert.equal(freeLetter([A, C]), 'B');
  assert.equal(freeLetter('ABCDEFG'.split('').map((l) => plan(l))), null);
});

test('texto da pasta', () => {
  assert.equal(planMeta(A, [done(19, 'idA')], NOW), '1 exercício · há 3 dias');
  assert.equal(planMeta(plan('B', 'Stiff', 'Leg press'), [], NOW), '2 exercícios · nova');
  assert.deepEqual([22, 21, 20].map((d) => daysAgo(new Date(2026, 11, d, 23), NOW)), ['hoje', 'ontem', 'há 2 dias']);
});

test('ficha a partir de um treino feito', () => {
  const list = exercisesFrom(done(20, null, ['Supino reto', 10, 40], ['Stiff', 12, 30], ['supino reto', 8, 45], ['Prancha', 0, 0]));
  assert.deepEqual(list, [{ name: 'Supino reto', sets: 2, reps: 10 }, { name: 'Stiff', sets: 1, reps: 12 }, { name: 'Prancha', sets: 1, reps: 1 }]);
  assert.equal(suggestedName(A.exercises), 'Peito');
  assert.equal(suggestedName([newPlanExercise('Inventado')]), '');
});

test('séries e repetições têm limite, e a ordem muda sem perder nada', () => {
  assert.deepEqual(changeExercise(A.exercises, 0, { sets: 0 })[0], { name: 'Supino reto', sets: 1, reps: 10 });
  assert.deepEqual(changeExercise(A.exercises, 0, { sets: 99, reps: 999 })[0], { name: 'Supino reto', sets: 12, reps: 100 });
  const list = ['x', 'y', 'z'].map((n) => newPlanExercise(n));
  assert.equal(moveBlockTo(list, 2, 1).map((e) => e.name).join(''), 'xzy');
  assert.equal(moveBlockTo(list, 0, 0), list);
});

test('a ficha vira treino ao vivo: séries dela, números da última vez, e o treino salvo aponta para ela', () => {
  const p: Plan = { ...A, exercises: [{ name: 'Supino reto', sets: 4, reps: 8 }] };
  const history = [done(20, null, ['Supino reto', 12, 42.5])];
  const s = planSession(p, 'm1', history);
  assert.deepEqual([s.items[0].sets.length, s.items[0].sets[3], s.planId], [4, { reps: 12, kg: 42.5, done: false }, 'idA']);
  assert.equal(planSession(p, 'm1', []).items[0].sets[0].reps, 8, 'na primeira vez, valem as repetições da ficha');
  const saved = sessionActivity(toggleRow(start(s, NOW.getTime()), 0, 0, NOW.getTime() + 60_000), history);
  assert.deepEqual([saved.planId, saved.title], ['idA', 'Treino A']);
  assert.deepEqual([removeItem(s, 0).planId, removeItem(s, 0).title], [null, '']);
});

const wod: Plan = { ...A, id: 'w1', modality: 'crossfit', name: '21-15-9', format: 'For Time', exercises: [{ name: 'Thruster', sets: 1, reps: 45 }, { name: 'Remo', sets: 1, reps: 0 }] };
const home: Plan = { ...A, id: 'h1', modality: 'home', name: 'Antes do banho', rounds: 5, exercises: [{ name: 'Flexão', sets: 1, reps: 10 }] };
const long: Plan = { ...A, id: 'r1', modality: 'run', name: 'Longão', exercises: [{ name: 'Ritmo leve', sets: 1, reps: 1, meters: 12_000 }] };

test('cada tipo de treino conta a ficha do seu jeito', () => {
  assert.equal(planMeta(wod, [], NOW), '2 movimentos · For Time · nova');
  assert.equal(planMeta({ ...wod, format: 'Outro' }, [], NOW), '2 movimentos · nova');
  assert.equal(planMeta(home, [{ ...done(21, 'h1'), modality: 'home' }], NOW), '5 rounds · 1 exercício · ontem');
  assert.equal(planMeta(long, [], NOW), '12 km · ritmo leve');
  assert.equal(planMeta({ ...long, exercises: [newPlanExercise('Aquecimento', 'run'), newPlanExercise('Tiro', 'run')] }, [], NOW), '3,4 km · 2 partes');
  assert.deepEqual([exerciseText('gym', { name: '', sets: 4, reps: 10 }), exerciseText('crossfit', wod.exercises[0]), exerciseText('crossfit', wod.exercises[1])], ['4 × 10', '45 repetições', '']);
  assert.deepEqual([exerciseText('run', newPlanExercise('Tiro', 'run')), exerciseText('run', long.exercises[0])], ['6 × 400 m', '12 km']);
});

test('os sete lugares são de cada tipo', () => {
  const all = [...'ABCDEFG'.split('').map((l) => plan(l)), wod];
  assert.equal(freeLetter(ofSport(all, 'gym')), null);
  assert.equal(freeLetter(ofSport(all, 'crossfit')), 'B');
  assert.equal(freeLetter(ofSport(all, 'run')), 'A');
});

test('a ficha de WOD ou de casa vira um registro preenchido, com as repetições do treino inteiro', () => {
  const form = { ...planForm(home, 'm1', NOW), minutes: '25' };
  assert.equal(formProblem(form), null);
  const saved = toActivity(form, [], NOW);
  assert.deepEqual([saved.title, saved.planId, saved.rounds, saved.moves], ['Antes do banho', 'h1', 5, [{ name: 'Flexão', reps: 50 }]]);
  const w = toActivity({ ...planForm(wod, 'm2', NOW), minutes: '13' }, [], NOW);
  assert.deepEqual([w.wod?.format, w.rounds, w.moves], ['For Time', null, [{ name: 'Thruster', reps: 45 }, { name: 'Remo', reps: null }]]);
  assert.deepEqual(planForm({ ...wod, format: 'AMRAP' }, 'm3', NOW).moves.map((m) => m.reps), ['', '']);
});

/** Todas as mudanças vão para a ficha. */
const ALL = { order: true, swapped: true, removed: true, sets: true, drops: true, added: true };

test('fim do treino: o que mudou em relação à ficha', () => {
  const abc = plan('A', 'Supino reto', 'Stiff', 'Remada baixa');
  const names = (list: { name: string }[]) => list.map((e) => e.name.split(' ')[0]).join(' ');
  const none = { order: false, joined: null, swapped: [], removed: [], sets: [], drops: [], added: [], left: [] };
  let s: LiveSession = start(planSession(abc, 'm1', []), 0);
  assert.deepEqual(planChanges(abc, s), none);

  // Adicionado só conta se foi feito, com as séries e as repetições de hoje.
  s = addItems(s, ['Rosca alternada', 'Hack'], []);
  assert.deepEqual(planChanges(abc, s).added, []);
  s = moveBlock(toggleRow(toggleRow(s, 3, 0, 1), 3, 1, 2), 3, 1, 3);
  assert.deepEqual(planChanges(abc, s), { ...none, added: [{ name: 'Rosca alternada', sets: 2, reps: 10 }] });
  assert.equal(names(updatedExercises(abc, s, ALL)), 'Supino Rosca Stiff Remada');

  // Ordem e exercício novo podem ser aceitos separados. As séries e as repetições da ficha não mudam.
  s = moveBlock(s, 3, 0, 4);
  assert.equal(planChanges(abc, s).order, true);
  assert.equal(names(updatedExercises(abc, s, ALL)), 'Remada Supino Rosca Stiff');
  assert.equal(names(updatedExercises(abc, s, { ...ALL, added: false })), 'Remada Supino Stiff');
  assert.equal(names(updatedExercises(abc, s, { ...ALL, order: false })), 'Supino Rosca Stiff Remada');
  assert.deepEqual(updatedExercises(abc, s, ALL)[0], { name: 'Remada baixa', sets: 3, reps: 10 });
});

test('fim do treino: tirar só sai da ficha se a pessoa aceitar, e ela não passa do limite', () => {
  const abc = plan('A', 'Supino reto', 'Stiff', 'Remada baixa');
  const s = removeItem(start(planSession(abc, 'm1', []), 0), 1);
  assert.deepEqual([planChanges(abc, s).order, planChanges(abc, s).removed], [false, ['Stiff']]);
  assert.deepEqual(updatedExercises(abc, s, ALL).map((e) => e.name), ['Supino reto', 'Remada baixa']);
  const swapped = moveBlock(s, 1, 0, 1);
  assert.deepEqual(updatedExercises(abc, swapped, { ...ALL, removed: false }).map((e) => e.name), ['Remada baixa', 'Supino reto', 'Stiff']);
  // Novo no fim do treino vai para o fim da ficha, mesmo com o último dela tirado hoje.
  const last = markAll(addItems(removeItem(start(planSession(abc, 'm1', []), 0), 2), ['Hack'], []), 2, 1);
  assert.deepEqual(updatedExercises(abc, last, { ...ALL, removed: false }).map((e) => e.name), ['Supino reto', 'Stiff', 'Remada baixa', 'Hack']);
  // O mesmo exercício duas vezes na ficha é um lugar para cada.
  const twice = plan('A', 'Supino reto', 'Stiff', 'Supino reto');
  assert.equal(planChanges(twice, start(planSession(twice, 'm1', []), 0)).order, false);
  const full = plan('A', ...Array.from({ length: 19 }, (_, i) => `Exercício ${i}`));
  let big = addItems(start(planSession(full, 'm1', []), 0), ['Hack', 'Stiff'], []);
  big = markAll(markAll(big, 19, 1), 20, 2);
  assert.deepEqual([planChanges(full, big).added.map((e) => e.name), planChanges(full, big).left], [['Hack'], ['Stiff']]);
  assert.equal(updatedExercises(full, big, { ...ALL, removed: false }).length, 20);
});

/** "A+B C": os que se fazem juntos. */
const shape = (list: { name: string; joined?: boolean }[]) => list.map((e, i) => `${i === 0 ? '' : e.joined ? '+' : ' '}${e.name[0]}`).join('');
const withPairs = (id: string, ...joined: number[]): Plan => {
  const p = plan('A', ...id.split(''));
  return { ...p, exercises: p.exercises.map((e, i) => (joined.includes(i) ? { ...e, joined: true } : e)) };
};

test('a ficha com bi-set e drop-set já começa montada', () => {
  const p = withPairs('ABC', 1);
  p.exercises[0] = { ...p.exercises[0], sets: 3, drops: [0, 0, 2] };
  const s = planSession(p, 'm1', []);
  assert.equal(shape(s.items), 'A+B C');
  assert.deepEqual(s.items[0].sets.map((r) => [r.kg, Boolean(r.drop)]), [[5, false], [5, false], [5, false], [4, true], [3, true]]);
  // Com histórico, cada carga é a da última vez; o drop-set que não estava lá é calculado.
  const past = { ...done(21, 'A'), sets: [['A', 10, 50], ['A', 8, 50], ['A', 6, 50], ['A', 5, 42]].map(([exercise, reps, weightKg], i) => ({ exercise: String(exercise), reps: Number(reps), weightKg: Number(weightKg), record: false, ...(i === 3 && { drop: true }) })) };
  assert.deepEqual(planSession(p, 'm2', [past]).items[0].sets.map((r) => [r.kg, r.reps]), [[50, 10], [50, 8], [50, 6], [42, 5], [34, 5]]);
  // A ficha manda: sem drop-set nela, o da última vez não volta.
  assert.equal(planSession(withPairs('A'), 'm3', [past]).items[0].sets.length, 3);
});

test('fim do treino: o bi-set vai para a ficha junto com a ordem', () => {
  const abcd = withPairs('ABCD');
  let s: LiveSession = start(planSession(abcd, 'm1', []), 0);
  s = joinBlocks(s, 3, 1, 1);
  assert.deepEqual(planChanges(abcd, s), { order: true, joined: { how: 'new', size: 2 }, swapped: [], removed: [], sets: [], drops: [], added: [], left: [] });
  assert.equal(shape(updatedExercises(abcd, s, ALL)), 'A B+D C');
  assert.equal(shape(updatedExercises(abcd, s, { ...ALL, order: false })), 'A B C D');
  // Vizinhos: só a ligação muda. Separar também é mudança.
  const near = joinBlocks(start(planSession(abcd, 'm1', []), 0), 1, 0, 1);
  assert.deepEqual([planChanges(abcd, near).order, shape(updatedExercises(abcd, near, ALL))], [false, 'A+B C D']);
  const tied = withPairs('ABCD', 1);
  const apart = splitItem(start(planSession(tied, 'm1', []), 0), 1, 1);
  assert.deepEqual([planChanges(tied, apart).joined, shape(updatedExercises(tied, apart, ALL))], [{ how: 'split', size: 2 }, 'A B C D']);
  // Tirar um dos dois só desfaz o bi-set se ele sair da ficha também. Pular não muda nada.
  const without = removeItem(start(planSession(tied, 'm1', []), 0), 0);
  assert.deepEqual([planChanges(tied, without).joined, planChanges(tied, without).removed], [null, ['A']]);
  assert.equal(shape(updatedExercises(tied, moveBlock(without, 2, 0, 1), { ...ALL, removed: false })), 'D A+B C');
  assert.equal(shape(updatedExercises(tied, without, ALL)), 'B C D');
  assert.equal(hasChanges(planChanges(tied, skipItem(start(planSession(tied, 'm1', []), 0), 0, 1))), false);
  // O que foi tirado hoje volta sem separar o bi-set novo.
  const hole = joinBlocks(removeItem(start(planSession(abcd, 'm1', []), 0), 1), 1, 0, 1);
  assert.equal(shape(updatedExercises(abcd, hole, { ...ALL, removed: false })), 'A+C B D');
});

test('fim do treino: exercício novo entra junto com quem ele foi feito', () => {
  const abc = withPairs('ABC');
  let s: LiveSession = joinBlocks(addItems(start(planSession(abc, 'm1', []), 0), ['Novo'], []), 3, 1, 1);
  s = toggleRow(s, 2, 0, 2);
  assert.deepEqual([planChanges(abc, s).order, planChanges(abc, s).joined, shape(updatedExercises(abc, s, ALL))], [false, null, 'A B+N C']);
  assert.equal(shape(updatedExercises(abc, s, { ...ALL, order: false })), 'A B+N C');
  assert.equal(shape(updatedExercises(abc, s, { ...ALL, added: false })), 'A B C');
});

test('fim do treino: drop-set feito vai para a ficha; o que não foi feito não tira nada dela', () => {
  const ab = withPairs('AB');
  let s: LiveSession = start(planSession(ab, 'm1', []), 0);
  s = addDrop(toggleRow(toggleRow(s, 0, 0, 1), 0, 1, 2), 0, 1, 2);
  assert.equal(hasChanges(planChanges(ab, s)), false, 'ainda não baixou');
  s = toggleRow(s, 0, 2, 3);
  assert.deepEqual(planChanges(ab, s).drops, ['A']);
  const [a] = updatedExercises(ab, s, ALL);
  assert.deepEqual([a.drops, dropText(a), updatedExercises(ab, s, { ...ALL, drops: false })[0]], [[0, 1, 0], 'Drop-set na 2ª série', ab.exercises[0]]);
  const saved = { ...ab, exercises: updatedExercises(ab, s, ALL) };
  assert.equal(hasChanges(planChanges(saved, start(planSession(saved, 'm2', []), 0))), false);
  // Série a mais, só para o drop-set: na ficha ele fica na última.
  let extra = addRow(start(planSession(ab, 'm1', []), 0), 0);
  extra = toggleRow(addDrop(toggleRow(extra, 0, 3, 1), 0, 3, 1), 0, 4, 2);
  assert.deepEqual(updatedExercises(ab, extra, { ...ALL, sets: false })[0].drops, [0, 0, 1]);
  assert.deepEqual([planChanges(ab, extra).sets, updatedExercises(ab, extra, ALL)[0].sets, updatedExercises(ab, extra, ALL)[0].drops], [[{ name: 'A', from: 3, to: 4 }], 4, [0, 0, 0, 1]]);
});

test('fim do treino: substituir troca o exercício no mesmo lugar da ficha', () => {
  const tied = withPairs('ABCD', 2);
  tied.exercises[1] = { ...tied.exercises[1], sets: 4, reps: 8, drops: [0, 0, 0, 1] };
  const s0 = start(planSession(tied, 'm1', []), 0);
  const s = replaceItem(s0, 1, 'Novo', [], 1);
  assert.equal(shape(s.items), 'A N+C D');
  assert.deepEqual(planChanges(tied, s), { order: false, joined: null, swapped: [{ from: 'B', to: 'Novo' }], removed: [], sets: [], drops: [], added: [], left: [] });
  assert.equal(shape(updatedExercises(tied, s, ALL)), 'A N+C D');
  assert.deepEqual(updatedExercises(tied, s, ALL)[1], { ...tied.exercises[1], name: 'Novo' });
  assert.deepEqual(updatedExercises(tied, s, { ...ALL, swapped: false }), tied.exercises);
  // Trocar de novo continua no lugar do primeiro; voltar para ele é não mudar nada.
  assert.deepEqual(planChanges(tied, replaceItem(s, 1, 'Zero', [], 2)).swapped, [{ from: 'B', to: 'Zero' }]);
  assert.equal(hasChanges(planChanges(tied, replaceItem(s, 1, 'B', [], 2))), false);
  // Mudou de lugar também: as duas mudanças são separadas.
  const far = moveBlock(s, 1, 0, 2);
  assert.equal(shape(updatedExercises(tied, far, ALL)), 'N+C A D');
  assert.equal(shape(updatedExercises(tied, far, { ...ALL, order: false })), 'A N+C D');
  assert.equal(shape(updatedExercises(tied, far, { ...ALL, swapped: false })), 'B+C A D');
  // Trocado no meio: o antigo guarda as séries feitas, e a ficha continua com o mesmo número.
  const half = replaceItem(toggleRow(s0, 1, 0, 1), 1, 'Novo', [], 2);
  assert.deepEqual(half.items.map((e) => [e.name, e.sets.filter((r) => !r.drop).length]), [['A', 3], ['B', 1], ['Novo', 3], ['C', 3], ['D', 3]]);
  assert.deepEqual([planChanges(tied, half).swapped, planChanges(tied, half).sets, planChanges(tied, half).added], [[{ from: 'B', to: 'Novo' }], [], []]);
  assert.deepEqual(updatedExercises(tied, half, ALL).map((e) => [e.name, e.sets]), [['A', 3], ['Novo', 4], ['C', 3], ['D', 3]]);
  // Por um que a ficha já tinha e saiu hoje: um sai, o outro fica.
  const known = replaceItem(removeItem(s0, 3), 0, 'D', [], 1);
  assert.deepEqual([planChanges(tied, known).swapped, planChanges(tied, known).removed], [[], ['A']]);
});

test('fim do treino: séries a mais ou a menos, e só o que a pessoa escolheu', () => {
  const ab = withPairs('AB');
  const s = removeRow(addRow(start(planSession(ab, 'm1', []), 0), 0), 1);
  assert.deepEqual(planChanges(ab, s).sets, [{ name: 'A', from: 3, to: 4 }, { name: 'B', from: 3, to: 2 }]);
  assert.deepEqual(updatedExercises(ab, s, { ...ALL, sets: ['B'] }).map((e) => e.sets), [3, 2]);
  // Série que ficou por fazer continua na ficha.
  assert.equal(hasChanges(planChanges(ab, toggleRow(start(planSession(ab, 'm1', []), 0), 0, 0, 1))), false);
  // Tirar todos os da ficha e aceitar deixaria ela vazia: a tela não deixa.
  const none = markAll(addItems(removeItem(removeItem(start(planSession(ab, 'm1', []), 0), 1), 0), ['Hack'], []), 0, 1);
  assert.deepEqual(updatedExercises(ab, none, { ...ALL, added: false }), []);
});

test('editar a ficha: tirar, e o drop-set que acompanha as séries', () => {
  const { exercises: list } = withPairs('ABCD');
  assert.deepEqual([shape(removeExercise(together(list, [0, 1]), 0)), shape(removeExercise(together(list, [0, 1, 2]), 1))], ['B C D', 'A+C D']);
  const drop = setDrops(list, 0, 'last');
  assert.deepEqual([drop[0].drops, dropText(drop[0]), dropText(setDrops(drop, 0, 'none')[0]), dropText(list[0])], [[0, 0, 1], 'Drop-set na última série', null, null]);
  assert.deepEqual([changeExercise(drop, 0, { sets: 4 })[0].drops, changeExercise(drop, 0, { sets: 2 })[0].drops], [[0, 0, 0, 1], [0, 1]]);
  const some = [{ ...list[0], drops: [1, 0, 2] }];
  assert.deepEqual([changeExercise(some, 0, { sets: 2 })[0].drops, dropText(some[0]), dropText({ ...some[0], drops: [1, 1, 1] })], [[1, 0], 'Drop-set na 1ª e 3ª séries', 'Drop-set em todas as séries']);
});

test('editor da ficha: juntar por escolha, mudar de lugar, trocar o equipamento e o drop-set', () => {
  const { exercises: list } = withPairs('ABCD');
  const pair = together(list, [2, 0]);
  assert.deepEqual([shape(pair), shape(together(pair, [0, 1, 3])), shape(together(pair, [0])), shape(together(list, []))], ['A+C B D', 'A+C+D B', 'A C B D', 'A B C D']);
  const tri = together(list, [0, 1, 2]);
  assert.equal(shape(together(tri, [1])), 'A B C D');
  assert.deepEqual([shape(moveBlockTo(pair, 0, 2)), shape(moveBlockTo(pair, 2, 0)), shape(joinBlocksIn(pair, 2, 0)), shape(joinBlocksIn(tri, 1, 0))], ['B D A+C', 'D A+C B', 'A+C+D B', 'A+B+C D']);
  assert.deepEqual([swapExercise(list, 0, 'Z')[0].name, swapExercise(list, 0, 'b')[0].name], ['Z', 'A']);
  const where = (w: 'none' | 'last' | 'all') => dropWhere(setDrops(list, 0, w)[0]);
  assert.deepEqual([where('none'), where('last'), where('all'), dropWhere({ ...list[0], drops: [1, 0, 1] })], ['none', 'last', 'all', 'custom']);
});

test('ficha montada pelo último treino traz o bi-set e o drop-set', () => {
  const one = (exercise: string, more = {}) => ({ exercise, reps: 10, weightKg: 20, record: false, ...more });
  const list = exercisesFrom({ ...done(21, null), sets: [one('A'), one('A'), one('A', { drop: true }), one('A', { drop: true }), one('B', { joined: true }), one('B', { joined: true })] });
  assert.deepEqual(list, [{ name: 'A', sets: 2, reps: 10, drops: [0, 2] }, { name: 'B', sets: 2, reps: 10, joined: true }]);
});

test('com quem o exercício se faz junto', () => {
  const list = withPairs('ABCD', 1, 2).exercises;
  assert.deepEqual(list.map((_, i) => comboText(list, i)), ['Tri-set com b e c', 'Tri-set com a e c', 'Tri-set com a e b', null]);
});

test('distância anda de 100 em 100 m até 1 km e depois de meio em meio', () => {
  const step = (meters: number, up: boolean) => stepMeters([{ name: 'Tiro', sets: 1, reps: 1, meters }], 0, up)[0].meters;
  assert.deepEqual([step(400, true), step(1000, true), step(1000, false), step(1500, false), step(100, false), step(50_000, true)], [500, 1500, 900, 1000, 100, 50_000]);
  assert.equal(setTotal(wod.exercises, 0, -3)[0].reps, 0);
  assert.equal(suggestedName(long.exercises, 'run'), 'Corrida de 12 km');
});
