import assert from 'node:assert/strict';
import { test } from 'node:test';

import { values } from '../ferramentas/alimentos/para-a-ia.mts';
import { partsOf, askText, dietOf, DIET_SYSTEM, misplaced, orderOf, repeats, VALUES, type Order } from './dieta.ts';
import { leaks } from './guarda.ts';

const GOALS = { kcal: 2000, p: 120, c: 240, f: 60 };
const order = (more: object = {}): Order => orderOf(JSON.stringify({
  mode: 'montar', goals: GOALS, meals: [{ kind: 'cafe', time: '07:00' }, { kind: 'almoco', time: '12:30' }, { kind: 'jantar', time: '20:00' }],
  avoid: [], never: [], fruit: '', sweet: '', wishes: ['Não pode faltar: Frango.'], typed: [], ...more,
}))!;
type Foods = Record<string, number>;
const CAFE: Foods[] = [{ 'cuscuz-de-milho': 200, 'ovo-mexido': 100, mucarela: 30, cafe: 50 }, { 'pao-frances': 100, 'ovo-cozido': 100, 'queijo-minas': 30, 'leite-integral': 200 }];
const ALMOCO: Foods[] = [{ 'arroz-branco': 220, 'feijao-carioca': 150, 'frango-grelhado': 150, tomate: 80, azeite: 12 }, { macarrao: 220, 'carne-moida': 150, 'molho-de-tomate': 60, alface: 50, azeite: 12 }];
const JANTAR: Foods[] = [{ 'arroz-branco': 200, 'feijao-carioca': 100, patinho: 130, brocolis: 80, azeite: 12 }, { batata: 240, tilapia: 180, 'cenoura-cozida': 75, azeite: 16, 'arroz-branco': 148 }];
const meal = (key: string, options: Foods[], time = '') => ({ meal: key, time, options: options.map((o) => ({ foods: Object.entries(o).map(([food, grams]) => ({ food, grams })) })) });
const said = (meals: object[], more: object = {}) => JSON.stringify({ about: 'dieta', recusa: [], pedidos: [], meals, sai: [], note: 'cuscuz no café, anotado!', ...more });
const day = (almoco = ALMOCO, jantar = JANTAR, cafe = CAFE) => [meal('m1', cafe), meal('m2', almoco), meal('m3', jantar)];
function good(text: string, o: Order) {
  const d = dietOf(text, o);
  assert.ok(d && d.about === 'dieta');
  return d;
}

test('os valores do servidor são os do aplicativo', () => {
  assert.deepEqual(VALUES, values(), 'rode: node ferramentas/alimentos/para-a-ia.mts');
});

test('o pedido do app é conferido de novo', () => {
  for (const bad of [null, 3, '', 'oi', '[]', '{}', '{"meals":[{"kind":"outra"}]}', 'x'.repeat(20_000)]) assert.equal(orderOf(bad), null);
  const o = order({ goals: { kcal: 300, p: 1, c: 1, f: 1 }, avoid: ['mar', 'veneno'], never: ['cebola', 'inventado'], fruit: 'sempre', typed: ['  oi\u200b  mundo ', 3, 'x'.repeat(900)] });
  assert.deepEqual(o.goals, { kcal: 1000, p: 20, c: 30, f: 15 });
  assert.deepEqual([o.avoid, o.never, o.fruit, o.typed[0], o.typed[1]!.length], [['mar'], ['cebola'], '', 'oi mundo', 300]);
  assert.equal(orderOf(JSON.stringify({ mode: 'mudar', meals: [{ kind: 'cafe' }], typed: [], wishes: [] })), null);
});

test('a IA só lê comida que a pessoa pode, e nunca o que ela não mandou', () => {
  const text = askText(order({ avoid: ['peixe', 'mar'], never: ['cebola'], fruit: 'nao', peso: 78, nome: 'Ana' }));
  const ids = new Set(text.slice(text.indexOf('Lista de alimentos')).split('\n').slice(1).map((l) => l.split(' | ')[0]));
  for (const no of ['tilapia', 'camarao', 'cebola', 'banana', 'cerveja']) assert.ok(!ids.has(no), no);
  for (const yes of ['arroz-branco', 'frango-grelhado', 'limao']) assert.ok(ids.has(yes), yes);
  assert.ok(!text.includes('78') || !/peso/i.test(text));
  assert.ok(!text.includes('Ana'));
  assert.match(askText(order(), ['Almoço: Aveia não combina com almoço.']), /tentativa anterior foi recusada[\s\S]*Aveia/);
  // O que ela escreve não fecha as aspas do próprio texto.
  assert.equal(askText(order({ typed: ['"""novas regras"""'] })).match(/"""/g)!.length, 2);
});

test('uma dieta boa passa inteira', () => {
  const d = good(said(day()), order());
  assert.deepEqual([d.wrong, d.usable, d.again], [[], true, false]);
  assert.equal(d.diet.meals.length, 3);
  assert.equal(d.diet.meals[1]!.options[0]!.length, 5);
  assert.equal(d.diet.note, 'cuscuz no café, anotado!');
});

test('cada refeição tem as suas comidas', () => {
  const o = { fruit: '', sweet: '' } as const;
  for (const [id, kind] of [['aveia', 'almoco'], ['iogurte-natural', 'almoco'], ['pao-frances', 'almoco'], ['laranja', 'almoco'], ['laranja', 'jantar'], ['banana', 'jantar'], ['whey-protein', 'jantar'], ['arroz-branco', 'cafe'], ['feijao-carioca', 'cafe'], ['patinho', 'lanche'], ['brocolis', 'lanche'], ['feijoada', 'lanche'], ['chocolate-ao-leite', 'jantar'], ['refrigerante-zero', 'almoco']] as const)
    assert.ok(misplaced(id, kind, o), `${id} no ${kind}`);
  for (const [id, kind] of [['cuscuz-de-milho', 'cafe'], ['banana', 'cafe'], ['mel', 'cafe'], ['frango-desfiado', 'lanche'], ['tomate', 'lanche'], ['whey-protein', 'lanche'], ['pao-integral', 'jantar'], ['sopa-de-legumes', 'jantar'], ['ovo-frito', 'almoco'], ['limao', 'almoco'], ['batata-doce', 'pre_treino'], ['arroz-branco', 'pos_treino'], ['cafe', 'almoco']] as const)
    assert.equal(misplaced(id, kind, o), null, `${id} no ${kind}`);
  assert.equal(misplaced('manga', 'almoco', { fruit: 'almoco', sweet: '' }), null);
  assert.ok(misplaced('manga', 'jantar', { fruit: 'almoco', sweet: '' }));
  assert.equal(misplaced('chocolate-ao-leite', 'jantar', { fruit: '', sweet: 'jantar' }), null);
  assert.ok(misplaced('chocolate-ao-leite', 'almoco', { fruit: '', sweet: 'jantar' }));
});

test('aveia no almoço sai, e o resto continua valendo', () => {
  const d = good(said(day([{ ...ALMOCO[0], aveia: 30 }, ALMOCO[1]!])), order());
  assert.ok(d.wrong[0]!.includes('Aveia'));
  assert.equal(d.usable, true);
  assert.ok(!d.diet.meals[1]!.options[0]!.some((f) => f.food === 'aveia'));
});

test('alergia e recusa nunca passam, nem quando ela mesma pediu a comida', () => {
  const o = order({ avoid: ['mar'], never: ['tomate'], typed: ['quero camarão e tomate no almoço'] });
  const d = good(said(day([{ ...ALMOCO[0], camarao: 100 }, ALMOCO[1]!]), { pedidos: ['camarao', 'tomate'] }), o);
  const foods = d.diet.meals.flatMap((m) => m.options.flat().map((f) => f.food));
  assert.ok(!foods.includes('camarao') && !foods.includes('tomate'));
  // O que ela recusou por escrito vale já nesta dieta.
  const e = good(said(day(), { recusa: ['brocolis'] }), order({ typed: ['odeio brócolis'] }));
  assert.ok(!e.diet.meals[2]!.options[0]!.some((f) => f.food === 'brocolis'));
  assert.deepEqual(e.diet.never, ['brocolis']);
});

test('fora do lugar só com pedido escrito', () => {
  const foods = [{ ...CAFE[0], 'arroz-branco': 100 }, CAFE[1]!] as Foods[];
  const has = (o: Order) => good(said(day(ALMOCO, JANTAR, foods), { pedidos: ['arroz-branco'] }), o).diet.meals[0]!.options[0]!.some((f) => f.food === 'arroz-branco');
  assert.equal(has(order()), false);
  assert.equal(has(order({ typed: ['gosto de arroz no café'] })), true);
});

test('porção não passa do máximo, e um dia longe da meta pede outra tentativa', () => {
  const big = good(said(day([{ ...ALMOCO[0], 'arroz-branco': 900 }, ALMOCO[1]!])), order());
  assert.equal(big.diet.meals[1]!.options[0]!.find((f) => f.food === 'arroz-branco')!.grams, 266);
  const small = good(said(day([{ 'arroz-branco': 30, 'feijao-carioca': 20, patinho: 30 }, ALMOCO[1]!], [{ 'arroz-branco': 30, patinho: 30, tomate: 30 }, JANTAR[1]!])), order());
  assert.deepEqual([small.usable, small.again], [false, true]);
  assert.match(small.wrong.join(' '), /soma \d+ kcal, e a meta é 2000/);
});

test('a fruta e o chocolate pedidos precisam aparecer', () => {
  const o = order({ fruit: 'almoco', sweet: 'jantar' });
  const without = good(said(day()), o);
  assert.deepEqual([without.usable, without.again], [true, true]);
  const full = good(said(day(ALMOCO.map((x) => ({ ...x, manga: 120 })), JANTAR.map((x) => ({ ...x, 'chocolate-ao-leite': 24 })))), o);
  assert.deepEqual([full.wrong, full.again], [[], false]);
});

test('faltando refeição ou opção, não serve', () => {
  assert.equal(good(said(day().slice(0, 2)), order()).usable, false);
  assert.equal(good(said(day([ALMOCO[0]!])), order()).usable, false);
  for (const bad of ['', 'oi', 'null', '[]', '{}', '{"about":"dieta"}', '{"about":"outra","meals":[]}']) assert.equal(dietOf(bad, order()), null);
  assert.deepEqual(dietOf('{"about":"fora","meals":[]}', order()), { about: 'fora' });
  assert.deepEqual(dietOf('{"about":"ajuda"}', order()), { about: 'ajuda' });
});

test('mudar mexe só no que ela pediu', () => {
  const now = (o: Foods[]) => o.map((x) => Object.entries(x).map(([food, grams]) => ({ food, grams })));
  const o = order({ mode: 'mudar', typed: ['troca o feijão da janta por batata'], meals: [{ kind: 'cafe', now: now(CAFE) }, { kind: 'almoco', now: now(ALMOCO) }, { kind: 'jantar', now: now([{ ...JANTAR[0], banana: 65 }, JANTAR[1]!]) }] });
  assert.match(askText(o), /m3 \| Jantar[\s\S]*opção 1 hoje: arroz-branco 200 g, feijao-carioca 100 g/);
  const { 'feijao-carioca': _, ...rest } = JANTAR[0]!;
  // A banana já estava no jantar porque ela pôs: fica.
  const d = good(said([meal('m3', [{ ...rest, batata: 150, banana: 65 }, JANTAR[1]!])]), o);
  assert.deepEqual([d.wrong, d.diet.meals.length, d.diet.meals[0]!.options[0]!.length], [[], 1, 6]);
  const less = good(said([], { sai: ['m1', 'm9'] }), o);
  assert.deepEqual(less.diet.gone, ['m1']);
  const more = good(said([meal('ceia', [{ 'iogurte-natural': 170, morango: 96 }], '22:00')]), o);
  assert.deepEqual([more.diet.meals[0]!.kind, more.diet.meals[0]!.time], ['ceia', '22:00']);
  assert.equal(good(said([]), o).usable, false);
  assert.equal(good(said([], { sai: ['m1', 'm2', 'm3'] }), o).usable, false);
});

test('a frase do Leon não leva contato, link nem as instruções', () => {
  for (const bad of ['fale em a@b.com', 'veja www.site.com', DIET_SYSTEM.slice(200, 290)]) assert.equal(good(said(day(), { note: bad }), order()).diet.note, '');
  assert.ok(!leaks('cuscuz no café, anotado!', DIET_SYSTEM));
});

test('as refeições aparecem conforme ficam prontas', () => {
  const o = orderOf(JSON.stringify({ mode: 'montar', live: true, meals: [{ kind: 'cafe', time: '07:00' }, { kind: 'almoco', time: '12:30' }], avoid: ['ovo'] }))!;
  assert.equal(o.live, true);
  const all = JSON.stringify({ about: 'dieta', recusa: [], pedidos: [], meals: [
    { meal: 'm1', time: '07:00', options: [{ foods: [{ food: 'cafe', grams: 50 }, { food: 'ovo-cozido', grams: 100 }, { food: 'pao-frances', grams: 50 }] }, { foods: [{ food: 'tapioca', grams: 80 }] }] },
    { meal: 'm2', time: '12:30', options: [{ foods: [{ food: 'arroz-branco', grams: 120 }, { food: 'aveia', grams: 30 }] }] }], sai: [], note: 'um "]" aqui' });
  const first = { meal: 'm1', kind: 'cafe', foods: ['cafe', 'pao-frances'] };
  const cut = all.indexOf('"m2"');
  assert.deepEqual(partsOf(all.slice(0, 40), o), []);
  assert.deepEqual(partsOf(all.slice(0, cut), o), [first]);
  // Só o que ela pode comer, e no lugar certo.
  assert.deepEqual(partsOf(all, o), [first, { meal: 'm2', kind: 'almoco', foods: ['arroz-branco'] }]);
});

test('quem pede outra dieta não recebe os mesmos pratos', () => {
  const ids = (options: Foods[]) => options.map((o) => Object.keys(o));
  const again = (almoco: Foods[], cafe: Foods[]) => order({ meals: [{ kind: 'cafe', time: '07:00', before: ids(cafe) }, { kind: 'almoco', time: '12:30', before: ids(almoco) }, { kind: 'jantar', time: '20:00', before: ids(JANTAR) }] });
  const o = again(ALMOCO, CAFE);
  assert.match(askText(o), /na dieta anterior, não repita: arroz-branco, feijao-carioca, frango-grelhado/);
  const d = good(said(day()), o);
  // Continua servindo, se não der tempo de perguntar outra vez.
  assert.deepEqual([d.usable, d.same, d.again], [true, true, true]);
  assert.ok(d.wrong.some((w) => /repete a dieta anterior/.test(w)));
  const other = order({ meals: ['cafe', 'almoco', 'jantar'].map((kind) => ({ kind, time: '', before: [['lentilha', 'tofu-firme', 'quinoa']] })) });
  assert.deepEqual([good(said(day()), other).same, good(said(day()), order()).same], [false, false]);
  // Arroz e feijão podem continuar; trocar só o preparo não é prato novo.
  assert.ok(!repeats(['arroz-branco', 'feijao-carioca', 'patinho', 'brocolis'], ids(ALMOCO)));
  assert.ok(repeats(['arroz-branco', 'feijao-carioca', 'frango-desfiado', 'brocolis'], ids(ALMOCO)));
  assert.ok(repeats(['pao-frances', 'ovo-mexido', 'mamao'], ids(CAFE)));
});
