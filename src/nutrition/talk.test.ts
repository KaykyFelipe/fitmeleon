import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { orderOf } from '../../ponte/dieta.ts';
import { LEGAL_VERSION } from '../legal/documents.ts';
import { blankDiet, blankOption, isBlank, rebuild, withOption, type Diet, type Wishes } from './diet.ts';
import { routineFrom } from './routine.ts';
import { avoidOf, foodOf, OWN, sumOf } from './foods.ts';
import { answered, answerOf, dietChanged, dietFrom, failOf, heard, answeredFor, leonLine, likesFor, partsOf, passing, lostOf, newsOf, nosFor, NO_WISHES, orderFor, readyDiet, refusals, shareOf, stepsOf, suits, type Eats } from './talk.ts';

const NONE = new Set<never>();
const WHO: Eats = { kinds: ['cafe', 'almoco', 'jantar'], goals: { kcal: 2000, proteinG: 120, carbsG: 240, fatG: 60 }, avoid: NONE };
const wish = (more: Partial<Wishes>): Wishes => ({ ...NO_WISHES, ...more });
const foods = (o: Record<string, number>) => Object.entries(o).map(([food, grams]) => ({ food, grams }));
const ANSWER = JSON.stringify({
  meals: [
    { meal: 'm1', kind: 'cafe', time: '06:30', options: [foods({ 'cuscuz-de-milho': 200, 'ovo-mexido': 100, mucarela: 30 }), foods({ 'pao-frances': 100, 'ovo-cozido': 100, 'queijo-minas': 30 })] },
    { meal: 'm2', kind: 'almoco', time: '', options: [foods({ 'arroz-branco': 200, 'feijao-carioca': 150, 'frango-grelhado': 150, tomate: 80, manga: 150 }), foods({ macarrao: 220, 'carne-moida': 150, 'molho-de-tomate': 60, manga: 150 })] },
    { meal: 'm3', kind: 'jantar', time: '', options: [foods({ 'arroz-branco': 200, 'feijao-carioca': 100, patinho: 130, brocolis: 80, azeite: 12, 'chocolate-ao-leite': 24 }), foods({ batata: 250, patinho: 150, azeite: 12, 'chocolate-ao-leite': 24 })] },
  ],
  gone: [], never: ['beterraba'], note: 'anotado!',
});
const MEALS = blankDiet(routineFrom(WHO.kinds)).meals;

test('as perguntas acompanham as respostas', () => {
  assert.deepEqual(stepsOf(NO_WISHES, WHO), ['likes', 'no', 'fruit', 'sweet', 'day', 'more']);
  assert.ok(stepsOf(wish({ no: ['peixe'] }), WHO).includes('shrimp'));
  assert.ok(!stepsOf(wish({ no: ['peixe'] }), { ...WHO, avoid: avoidOf('', ['frutos_do_mar'], []) }).includes('shrimp'));
  // Sem leite, não há chocolate na tabela para oferecer.
  assert.ok(!stepsOf(wish({ no: ['leite'] }), WHO).includes('sweet'));
  assert.ok(!stepsOf(NO_WISHES, { ...WHO, kinds: ['cafe'] }).includes('sweet'));
  const steps = stepsOf(NO_WISHES, WHO);
  steps.forEach((_, i) => i && assert.ok(shareOf(steps, i) > shareOf(steps, i - 1) && shareOf(steps, i) < 1));
});

test('não oferece o que ela não pode comer nem pergunta o que já disse', () => {
  assert.equal(likesFor(NONE).length, 9);
  const vegan = avoidOf('vegana', [], []);
  assert.equal(likesFor(vegan).length, 9);
  for (const c of likesFor(vegan)) assert.ok(suits(foodOf(c.food)!, vegan, NO_WISHES), c.id);
  assert.ok(!nosFor(vegan, []).some((n) => n.id === 'peixe' || n.id === 'leite'));
  assert.ok(!nosFor(NONE, ['peixe', 'queijo']).some((n) => n.id === 'peixe' || n.id === 'leite'));
});

test('o que ela escreve também conta, sem entender demais', () => {
  assert.deepEqual(heard('não gosto de peixe'), ['peixe']);
  assert.deepEqual(heard('Fígado, cebola e jiló'), ['figado', 'cebola', 'jilo']);
  assert.deepEqual(heard('peixe cru'), []);
  assert.deepEqual(heard('como tudo menos cebola roxa'), []);
  assert.deepEqual(heard('doce de leite'), ['leite']);
});

test('só avança com alguma resposta', () => {
  assert.ok(!answered(NO_WISHES, 'likes'));
  assert.ok(answered(wish({ likes: ['ovo'] }), 'likes'));
  assert.ok(answered(wish({ said: { likes: 'pequi' } }), 'likes'));
  assert.ok(!answered(wish({ said: { likes: '  ' } }), 'likes'));
  assert.ok(answered(wish({ cheap: true }), 'day'));
  for (const step of stepsOf(wish({ no: ['peixe'] }), WHO)) assert.ok(leonLine(step, NO_WISHES).length <= 24 && leonLine(step, wish({ likes: ['ovo'], no: ['peixe'], fruit: 'nao', sweet: 'nao', day: 'casa' })).length <= 24);
});

test('o pedido leva só metas, refeições e gostos, e o servidor entende', () => {
  const w = wish({ likes: ['frango', 'arroz'], no: ['peixe', 'cebola'], fruit: 'almoco', sweet: 'jantar', day: 'marmita', cheap: true, said: { more: 'quero cuscuz no café' } });
  const text = orderFor(w, WHO, MEALS);
  assert.deepEqual(Object.keys(JSON.parse(text)).sort(), ['avoid', 'fruit', 'goals', 'live', 'meals', 'mode', 'never', 'sweet', 'typed', 'wishes']);
  assert.deepEqual(Object.keys(JSON.parse(text).meals[0]).sort(), ['kind', 'time']);
  const o = orderOf(text)!;
  assert.deepEqual([o.mode, o.goals, o.avoid, o.never, o.fruit, o.sweet], ['montar', { kcal: 2000, p: 120, c: 240, f: 60 }, ['peixe'], ['cebola'], 'almoco', 'jantar']);
  assert.deepEqual(o.typed, ['Pediu também: quero cuscuz no café']);
  assert.ok(o.wishes.includes('Não pode faltar: Frango e Arroz.') && o.wishes.includes('Quer gastar pouco.'));
});

test('a resposta vira a dieta dela, nas refeições que ela já tinha', () => {
  const d = dietFrom(answerOf(ANSWER)!, wish({ no: ['peixe'] }), WHO, MEALS)!;
  assert.deepEqual(d.meals.map((m) => m.id), MEALS.map((m) => m.id));
  assert.equal(d.meals[0]!.time, '06:30');
  assert.ok(!d.meals.some(isBlank));
  assert.deepEqual(d.wishes!.never, ['beterraba']);
  for (const k of [0, 1]) assert.ok(Math.abs(sumOf(d.meals.flatMap((m) => m.options[k]!.items))[0] / 2000 - 1) < 0.1);
  // A alergia é conferida de novo aqui, mesmo que o servidor tenha deixado passar.
  const safe = dietFrom(answerOf(ANSWER)!, NO_WISHES, { ...WHO, avoid: avoidOf('', ['gluten'], []) }, MEALS)!;
  assert.ok(safe.meals.every((m) => m.options.every((o) => o.items.every((i) => !foodOf(i.food)!.has?.includes('gluten')))));
  for (const bad of ['', 'oi', '{}', '{"meals":[]}']) assert.equal(answerOf(bad) && dietFrom(answerOf(bad)!, NO_WISHES, WHO, MEALS), null);
});

test('enquanto a IA monta, só passa o que ela come', () => {
  const w = wish({ no: ['peixe', 'cebola'], fruit: 'nao' });
  const all = passing(readyDiet(NO_WISHES, WHO, MEALS), NONE, w, 'troca o feijão por batata');
  assert.equal(all.length, MEALS.length);
  assert.ok(all.every((foods) => foods.length > 0 && foods.every((id) => suits(foodOf(id)!, NONE, w) && !/feij|batata/.test(id))));
  // Cada recusa aparece na refeição que levaria aquilo.
  const no = (x: Wishes, avoid = NONE as Eats['avoid']) => refusals(x, avoid).map((r) => [r.label, r.kinds.includes('cafe'), r.kinds.includes('almoco')]);
  assert.deepEqual(no(w), [['peixe', false, true], ['cebola', false, true]]);
  assert.deepEqual(no(wish({ no: ['leite', 'figado', 'jilo'] })), [['fígado', false, true], ['leite', true, false], ['jiló', false, true]]);
  assert.deepEqual(no(wish({ said: { no: 'Beterraba, mamão e aveia' } })), [['beterraba', false, true], ['mamão', true, false], ['aveia', true, false]]);
  assert.deepEqual(no(wish({ said: { no: 'como tudo menos beterraba' } })), []);
  // Com alergia ninguém brinca.
  assert.deepEqual(no(wish({ said: { no: 'amendoim' } }), avoidOf('', [], ['amendoim'])), []);
});

test('mudar guarda o resto como estava', () => {
  const built = dietFrom(answerOf(ANSWER)!, NO_WISHES, WHO, MEALS)!;
  const mine = { food: OWN, name: 'Farofa da vó', grams: 30, unit: null, v: [400, 5, 60, 15, 5] as [number, number, number, number, number] };
  const diet: Diet = { ...built, meals: built.meals.map((m) => (m.kind === 'jantar' ? { ...m, name: 'Janta', options: m.options.map((o, k) => (k ? o : { ...o, items: [...o.items, mine] })) } : m)) };
  const jantar = diet.meals[2]!;
  const sent = orderOf(orderFor(NO_WISHES, WHO, diet.meals, { text: 'troca o feijão da janta por batata', chips: [] }))!;
  assert.equal(sent.mode, 'mudar');
  assert.ok(!JSON.stringify(sent).includes('Farofa'));
  const keep = jantar.options[0]!.items.filter((i) => i.food !== OWN && i.food !== 'feijao-carioca').map(({ food, grams }) => ({ food, grams }));
  const reply = { meals: [{ meal: 'm3', kind: 'jantar' as const, time: '19:00', options: [[...keep, { food: 'batata', grams: 150 }], jantar.options[1]!.items] }], gone: [], never: [], note: '' };
  const next = dietChanged(reply, diet, WHO, [])!;
  const now = next.meals.find((m) => m.id === jantar.id)!;
  assert.deepEqual([now.name, now.time, now.options[0]!.id], ['Janta', '19:00', jantar.options[0]!.id]);
  assert.ok(now.options[0]!.items.some((i) => i.name === 'Farofa da vó'));
  assert.deepEqual(next.meals.filter((m) => m.id !== jantar.id), diet.meals.filter((m) => m.id !== jantar.id));
  assert.deepEqual(newsOf(diet, next).map((n) => [n.meal, n.was?.food, n.now.food]), [['Janta', 'feijao-carioca', 'batata']]);
  assert.deepEqual(lostOf(diet, next), []);
  const less = dietChanged({ meals: [], gone: ['m1'], never: [], note: '' }, diet, WHO, ['menos'])!;
  assert.deepEqual([less.meals.length, less.changes], [2, ['menos']]);
  const more = dietChanged({ meals: [{ meal: 'ceia', kind: 'ceia', time: '', options: [[{ food: 'iogurte-natural', grams: 170 }]] }], gone: [], never: [], note: '' }, diet, WHO, [])!;
  assert.equal(more.meals.at(-1)!.name, 'Ceia');
  const none = dietChanged({ ...reply, meals: [{ ...reply.meals[0]!, options: [[...keep, { food: 'frango-grelhado', grams: 100 }]] }] }, diet, WHO, ['sem_frango'])!;
  assert.ok(!none.meals[2]!.options[0]!.items.some((i) => i.food === 'frango-grelhado'));
});

test('sem a IA, a dieta pronta também respeita a conversa', () => {
  const w = wish({ no: ['peixe', 'cebola'], fruit: 'nao', cheap: true });
  const d = readyDiet(w, WHO, MEALS);
  assert.deepEqual(d.meals.map((m) => m.id), MEALS.map((m) => m.id));
  for (const i of d.meals.flatMap((m) => m.options.flatMap((o) => o.items))) assert.ok(suits(foodOf(i.food)!, NONE, w), i.food);
  // Nada de fruta no jantar das refeições prontas.
  assert.ok(readyDiet(NO_WISHES, { ...WHO, goals: { kcal: 2832, proteinG: 156, carbsG: 381, fatG: 74 } }, MEALS).meals[2]!.options.every((o) => o.items.every((i) => foodOf(i.food)!.group !== 'fruta' && i.grams <= 300)));
});

test('a opção que a pessoa fez não some quando a dieta é refeita', () => {
  const built = dietFrom(answerOf(ANSWER)!, NO_WISHES, WHO, MEALS)!;
  const at = built.meals[1]!;
  const blank = blankOption();
  const empty: Diet = { ...built, meals: built.meals.map((m) => (m === at ? { ...m, options: [...m.options, blank] } : m)) };
  const mineOf = (d: Diet | null) => d!.meals.find((m) => m.id === at.id)!.options.find((o) => o.id === blank.id);
  // Vazia, não há o que guardar.
  assert.equal(mineOf(readyDiet(NO_WISHES, WHO, empty.meals)), undefined);
  const diet = withOption(empty, at.id, blank.id, () => [{ food: 'lasanha', grams: 300, unit: null }, { food: 'alface', grams: 40, unit: null }]);
  const mine = mineOf(diet)!;
  assert.equal(mine.own, true);
  // Mudar uma opção pronta não faz dela uma opção da pessoa.
  assert.equal(withOption(built, at.id, at.options[0]!.id, (now) => now.slice(1)).meals[1]!.options[0]!.own, undefined);
  const again = [dietFrom(answerOf(ANSWER)!, NO_WISHES, WHO, diet.meals), readyDiet(NO_WISHES, WHO, diet.meals), rebuild(diet, WHO.kinds, WHO.goals, NONE, ['barata'])];
  for (const d of again) {
    assert.deepEqual(mineOf(d), mine);
    assert.equal(d!.meals.find((m) => m.id === at.id)!.options.length, 3);
  }
  // Com as cinco cheias, as da pessoa têm lugar e as novas ocupam o resto.
  const full = { ...diet, meals: diet.meals.map((m) => (m.id === at.id ? { ...m, options: [1, 2, 3, 4].map((n) => ({ ...mine, id: `minha${n}` })) } : m)) };
  assert.deepEqual(readyDiet(NO_WISHES, WHO, full.meals).meals[1]!.options.map((o) => o.own ?? false), [false, true, true, true, true]);
  // Menos refeições: sai uma que não tenha opção dela.
  const night = { ...built, meals: built.meals.map((m) => (m.kind === 'cafe' ? { ...m, options: [...m.options, mine] } : m)) };
  assert.deepEqual(rebuild(night, WHO.kinds, WHO.goals, NONE, ['menos']).meals.map((m) => m.kind), ['cafe', 'almoco']);
});

test('ao mudar, a opção da pessoa aceita uma troca, mas não some nem vira outro prato', () => {
  const built = dietFrom(answerOf(ANSWER)!, NO_WISHES, WHO, MEALS)!;
  const at = built.meals[1]!;
  const mine = { id: 'minha', own: true as const, items: [{ food: 'lasanha', grams: 300, unit: null }, { food: 'alface', grams: 40, unit: null }, { food: 'feijao-carioca', grams: 100, unit: null }] };
  const diet: Diet = { ...built, meals: built.meals.map((m) => (m === at ? { ...m, options: [...m.options, mine] } : m)) };
  const said = (...options: { food: string; grams: number }[][]) => dietChanged({ meals: [{ meal: 'm2', kind: 'almoco', time: '', options }], gone: [], never: [], note: '' }, diet, WHO, [])!;
  const [one, two] = at.options.map((o) => o.items);
  const mineOf = (d: Diet) => d.meals[1]!.options.at(-1)!;
  assert.deepEqual(mineOf(said(one!, two!)), mine);
  assert.deepEqual(mineOf(said(one!, two!, foods({ tilapia: 150, batata: 200 }))), mine);
  const swapped = said(one!, two!, foods({ lasanha: 300, alface: 40, batata: 150 }));
  assert.deepEqual([mineOf(swapped).own, mineOf(swapped).items.map((i) => i.food)], [true, ['lasanha', 'alface', 'batata']]);
  assert.deepEqual(newsOf(diet, swapped).map((n) => [n.was?.food, n.now.food]), [['feijao-carioca', 'batata']]);
  // Outra dieta inteira: os pratos do Leon mudam, e o dela continua.
  const other = JSON.parse(ANSWER) as { meals: { options: { food: string; grams: number }[][] }[] };
  const old = { ...diet, meals: diet.meals.map((m) => ({ ...m, options: m.options.map((o) => ('own' in o ? o : { ...o, items: [{ food: 'lentilha', grams: 100, unit: null }] })) })) };
  const next = dietChanged(answerOf(JSON.stringify(other))!, old, WHO, ['outras'])!;
  assert.deepEqual(next.meals[1]!.options.find((o) => o.id === 'minha'), mine);
  for (const k of [0, 1]) assert.ok(Math.abs(sumOf(next.meals.flatMap((m) => m.options[k]!.items))[0] / 2000 - 1) < 0.06);
});

test('montar de novo é outra dieta, mesmo com as mesmas respostas', () => {
  const first = dietFrom(answerOf(ANSWER)!, NO_WISHES, WHO, MEALS)!;
  const order = orderOf(orderFor(NO_WISHES, WHO, first.meals))!;
  assert.equal(order.mode, 'montar');
  assert.ok(order.meals[0]!.before[0]!.includes('cuscuz-de-milho') && order.meals.every((m) => m.now.length === 0));
  // A dieta pronta também muda de prato.
  const [a, b] = [readyDiet(NO_WISHES, WHO, MEALS), readyDiet(NO_WISHES, WHO, readyDiet(NO_WISHES, WHO, MEALS).meals)];
  a.meals.forEach((m, i) => b.meals[i]!.options.forEach((o) => assert.ok(m.options.every((x) => x.items.filter((z) => o.items.some((y) => y.food === z.food)).length <= x.items.length / 2), m.name)));
});

test('pedir outra dieta inteira em Mudar também fecha os números', () => {
  const diet = readyDiet(NO_WISHES, WHO, MEALS);
  const other = JSON.parse(ANSWER) as { meals: { options: { food: string; grams: number }[][] }[] };
  const half = { ...other, meals: other.meals.map((m) => ({ ...m, options: m.options.map((o) => o.map((i) => ({ ...i, grams: Math.round(i.grams * 0.7) }))) })) };
  const before = { ...diet, meals: diet.meals.map((m) => ({ ...m, options: m.options.map((o) => ({ ...o, items: o.items.slice(0, 1).map((i) => ({ ...i, food: 'lentilha' })) })) })) };
  const next = dietChanged(answerOf(JSON.stringify(half))!, before, WHO, ['outras'])!;
  for (const k of [0, 1]) assert.ok(Math.abs(sumOf(next.meals.flatMap((m) => m.options[k]!.items))[0] / 2000 - 1) < 0.06);
});

test('a pessoa nunca lê um motivo interno', () => {
  assert.deepEqual(['teto', 'sem-chave', 'negada', 'limite', 'ajuda', 'toString'].map((f) => failOf(f, false)), ['ocupada', 'ocupada', 'erro', 'limite', 'ajuda', 'erro']);
  assert.equal(failOf('limite', true), 'limite-mudar');
});

test('aceitar a Política de hoje não vale como autorização para a IA', () => {
  const old = readFileSync(new URL('../../firebase/firestore.rules', import.meta.url), 'utf8').match(/textVersion == '([\d-]+)'/)?.[1];
  assert.ok(old && LEGAL_VERSION > old, `${LEGAL_VERSION} e ${old}`);
});

test('a resposta sobre uma refeição que ela não faz mais não vale', () => {
  const w = answeredFor(wish({ sweet: 'jantar', fruit: 'almoco' }), ['cafe', 'almoco']);
  assert.deepEqual([w.sweet, w.fruit], ['', 'almoco']);
});

test('as notícias do meio do caminho não são a resposta', () => {
  const parts = partsOf('{"parts":[{"meal":"m1","kind":"cafe","foods":["cafe","nada"]},{"kind":"x"}]}')!;
  assert.deepEqual(parts, [{ meal: 'm1', kind: 'cafe', foods: ['cafe'] }]);
  for (const other of [ANSWER, '', 'oi']) assert.equal(partsOf(other), null);
});
