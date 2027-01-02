import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_DAY, type Day } from '../nutrition/diet.ts';
import { USUAL_ROUTINE, type Planned } from '../nutrition/routine.ts';
import { followNotices, islandOf, linkOf, mealTitle, newcomers, onlyOption, remindersOf, REMINDER, standingOf, targetOfLink, toTarget, waterText, type Came } from './plan.ts';

const ALL = { follows: true, meals: true, water: true };
const meals = USUAL_ROUTINE.map((m, i) => ({ ...m, id: `r${i}` }));
const noon = new Date(2027, 0, 1, 12, 0);
const ate = (...ids: string[]): Day => ({ water: 0, eaten: Object.fromEntries(ids.map((id) => [id, { name: '', items: [], v: [0, 0, 0, 0, 0], at: 0 }])) });
const today = (list: ReturnType<typeof remindersOf>) => list.filter((r) => r.at.getDate() === 1);

test('a água diz que nada foi registrado, quanto falta ou, com a meta batida, nada', () => {
  assert.equal(waterText(0, 2700), 'Você ainda não registrou nenhuma água hoje. Registre agora.');
  assert.equal(waterText(0, null), 'Você ainda não registrou nenhuma água hoje. Registre agora.');
  assert.equal(waterText(500, 2700), 'Faltam 2,2 litros para bater a meta de água de hoje. Registre agora.');
  assert.equal(waterText(1500, 2700), 'Falta 1,2 litro para bater a meta de água de hoje. Registre agora.');
  assert.equal(waterText(700, 2700), 'Faltam 2 litros para bater a meta de água de hoje. Registre agora.');
  assert.equal(waterText(2400, 2700), 'Faltam 300 ml para bater a meta de água de hoje. Registre agora.');
  assert.equal(waterText(2699, 2700), 'Faltam 10 ml para bater a meta de água de hoje. Registre agora.');
  // 1.996 ml arredonda para 2 litros, no plural.
  assert.match(waterText(4, 2000)!, /^Faltam 2 litros /);
  assert.equal(waterText(2700, 2700), null);
  assert.equal(waterText(500, null), null);
});

test('o título da refeição usa o nome dela', () => {
  const named = (kind: Planned['kind'], name: string) => mealTitle({ kind, name, time: '12:00' });
  assert.equal(named('almoco', 'Almoço'), 'Hora do almoço');
  assert.equal(named('ceia', 'Ceia'), 'Hora da ceia');
  assert.equal(named('lanche', 'Lanche da manhã'), 'Hora do lanche da manhã');
  assert.equal(named('almoco', 'Marmita'), 'Hora de comer: Marmita');
});

test('hoje só lembra do que ainda falta e do que ainda vai chegar', () => {
  const list = today(remindersOf({ meals, today: ate('r2'), waterMl: 2700 }, ALL, noon));
  assert.deepEqual(list.map((r) => `${r.at.getHours()}:${String(r.at.getMinutes()).padStart(2, '0')} ${r.title}`), ['16:00 Hora do lanche da tarde', '17:00 Água', '20:00 Hora do jantar']);
  assert.deepEqual(list[0]!.target, { open: 'meal', meal: 'r3', day: '2027-01-01' });
});

test('com a meta de água batida, hoje fica quieto e amanhã volta', () => {
  const list = remindersOf({ meals, today: { ...EMPTY_DAY, water: 3000 }, waterMl: 2700 }, { ...ALL, meals: false }, noon);
  assert.equal(today(list).length, 0);
  assert.match(list[0]!.body, /ainda não registrou/);
  assert.equal(list[0]!.at.getDate(), 2);
});

test('cada chave desliga só o seu assunto', () => {
  const life = { meals, today: EMPTY_DAY, waterMl: 2700 };
  assert.ok(remindersOf(life, { ...ALL, water: false }, noon).every((r) => r.target.open === 'meal'));
  assert.ok(remindersOf(life, { ...ALL, meals: false }, noon).every((r) => r.target.open === 'water'));
  assert.deepEqual(remindersOf(life, { follows: true, meals: false, water: false }, noon), []);
});

test('a água não cai em cima de uma refeição, e cabe no limite do iPhone', () => {
  const many: (Planned & { id: string })[] = Array.from({ length: 10 }, (_, i) => ({ id: `m${i}`, kind: 'lanche', name: `Lanche ${i}`, time: `${String(8 + i).padStart(2, '0')}:30` }));
  const list = remindersOf({ meals: many, today: EMPTY_DAY, waterMl: 2000 }, ALL, new Date(2027, 0, 1, 0, 0));
  assert.equal(list.length, 60);
  assert.equal(new Set(list.map((r) => r.id)).size, 60);
  assert.ok(list.every((r) => r.id.startsWith(REMINDER)));
  const first = today(list);
  assert.equal(first.filter((r) => r.target.open === 'water').length, 1);
  for (const w of first.filter((r) => r.target.open === 'water')) for (const m of first.filter((r) => r.target.open === 'meal')) assert.ok(Math.abs(w.at.getTime() - m.at.getTime()) >= 20 * 60_000);
});

test('a ilha leva só os próximos lembretes, com a hora ou a água do lado direito', () => {
  const life = { meals, today: { ...EMPTY_DAY, water: 1500 }, waterMl: 2700 };
  const list = islandOf(remindersOf(life, ALL, noon), life, 'ana', noon);
  assert.equal(list.length, 20);
  assert.deepEqual(list.slice(0, 3).map((i) => [i.side, i.water]), [['12:30', false], ['16:00', false], ['1,5 L', true]]);
  assert.equal(list[2]!.url, 'fitmeleon://aviso?open=water');
  assert.equal(list[0]!.at, new Date(2027, 0, 1, 12, 30).getTime());
  assert.deepEqual([list[2]!.ml, list[2]!.goalMl, list[2]!.day, list[0]!.ml], [1500, 2700, '2027-01-01', 0]);
});

test('na ilha fica a última refeição que passou da hora, até ser registrada ou chegar a próxima', () => {
  const at = (hour: number, minute = 0) => new Date(2027, 0, 1, hour, minute);
  const left = (day: Day, now: Date, wanted = ALL) => standingOf({ meals, today: day, waterMl: 2700 }, wanted, now).map((r) => `${r.at.getDate()} ${r.title}`);
  assert.deepEqual(left(EMPTY_DAY, at(12, 30)), ['1 Hora do almoço']);
  assert.deepEqual(left(EMPTY_DAY, at(15, 59)), ['1 Hora do almoço']);
  assert.deepEqual(left(EMPTY_DAY, at(16)), ['1 Hora do lanche da tarde']);
  assert.deepEqual(left(ate('r2'), at(13)), []);
  // A anterior, sem registro, não volta quando a última já foi.
  assert.deepEqual(left(ate('r3'), at(16, 30)), []);
  // Depois da meia-noite, o jantar de ontem continua.
  assert.deepEqual(left(EMPTY_DAY, at(0, 30)), ['31 Hora do jantar']);
  assert.deepEqual(left(EMPTY_DAY, at(13), { ...ALL, meals: false }), []);
});

test('a água fica na ilha até bater a meta', () => {
  const left = (water: number, waterMl: number | null) => standingOf({ meals, today: { ...EMPTY_DAY, water }, waterMl }, { ...ALL, meals: false }, new Date(2027, 0, 1, 18, 0)).map((r) => r.side);
  assert.deepEqual(left(1500, 2700), ['1,5 L']);
  assert.deepEqual(left(2700, 2700), []);
  assert.deepEqual(left(500, null), ['0,5 L']);
  assert.deepEqual(standingOf({ meals, today: EMPTY_DAY, waterMl: 2700 }, { ...ALL, meals: false }, noon), []);
});

test('o que já está na ilha tem o mesmo nome de quando foi marcado', () => {
  const life = { meals, today: EMPTY_DAY, waterMl: 2700 };
  const marked = remindersOf(life, ALL, noon).map((r) => r.id);
  for (const r of standingOf(life, ALL, new Date(2027, 0, 1, 21, 0))) assert.ok(marked.includes(r.id));
});

test('o Comi da ilha só registra direto quando a refeição tem uma comida só', () => {
  const food = { id: 'a', items: [{ food: 'arroz', grams: 100, unit: null }] };
  const blank = { id: 'b', items: [] };
  const other = { ...food, id: 'c' };
  assert.equal(onlyOption({ options: [food, blank] })?.id, 'a');
  assert.equal(onlyOption({ options: [food, other] }), undefined);
  assert.equal(onlyOption({ options: [blank] }), undefined);
  assert.equal(onlyOption(undefined), undefined);
  const life = { meals: meals.map((m) => (m.id === 'r2' ? { ...m, options: [food] } : m)), today: EMPTY_DAY, waterMl: null };
  const [lunch, snack] = islandOf(remindersOf(life, ALL, noon), life, 'ana', noon);
  assert.deepEqual([lunch!.meal, lunch!.option, lunch!.owner, snack!.option], ['r2', 'a', 'ana', '']);
});

test('o endereço da ilha volta a ser o destino', () => {
  for (const t of [{ open: 'meal', meal: 'a b&c', day: '2027-01-01' }, { open: 'water' }, { open: 'person', id: 'ana' }] as const) assert.deepEqual(targetOfLink(linkOf(t)), t);
  assert.deepEqual(targetOfLink('/aviso?open=water'), { open: 'water' });
  assert.equal(targetOfLink('fitmeleon://aviso?open=%'), null);
  assert.equal(targetOfLink('fitmeleon://aviso?open=outro'), null);
  assert.equal(targetOfLink('/@ana'), undefined);
});

test('quem já seguia não vira aviso, quem chega depois vira uma vez só', () => {
  const ana: Came = { id: 'ana', at: 100, pending: false };
  const bia: Came = { id: 'bia', at: 200, pending: false };
  const first = newcomers([ana], null);
  assert.deepEqual(first, { fresh: [], told: { until: 100, ids: [] } });
  const second = newcomers([ana, bia], first.told);
  assert.deepEqual(second.fresh, [bia]);
  assert.deepEqual(newcomers([ana, bia], second.told).fresh, []);
  // Deixou de seguir e voltou.
  assert.deepEqual(newcomers([{ ...bia, at: 300 }], second.told).fresh, []);
  // Ninguém seguia na primeira vez: a primeira pessoa já avisa.
  assert.deepEqual(newcomers([ana], newcomers([], null).told).fresh, [ana]);
});

test('o aviso leva ao perfil; o pedido e a lista grande, às Notificações', () => {
  const names = (id: string) => ({ ana: 'Ana' })[id] ?? '';
  const [one] = followNotices([{ id: 'ana', at: 1, pending: false }], names);
  assert.equal(one!.body, 'Ana seguiu você');
  assert.deepEqual(one!.target, { open: 'person', id: 'ana' });
  const [ask] = followNotices([{ id: 'x', at: 1, pending: true }], names);
  assert.equal(ask!.body, 'Alguém quer seguir você');
  assert.deepEqual(ask!.target, { open: 'requests' });
  const many = followNotices(['a', 'b', 'c', 'ana'].map((id, at) => ({ id, at, pending: false })), names);
  assert.equal(many.length, 1);
  assert.equal(many[0]!.body, 'Ana e mais 3 pessoas seguiram você');
});

test('o destino do toque é conferido', () => {
  for (const t of [{ open: 'person', id: 'ana' }, { open: 'requests' }, { open: 'water' }, { open: 'meal', meal: '', day: '2027-01-01' }] as const) assert.deepEqual(toTarget({ ...t }), t);
  for (const bad of [null, undefined, {}, { open: 'person' }, { open: 'person', id: '../x' }, { open: 'meal', meal: 'a', day: 'ontem' }, { open: 'outro' }]) assert.equal(toTarget(bad), null);
});
